import { useCallback, useEffect, useRef, useState } from "react"
import { Camera, CameraOff, Loader2, RotateCcw } from "lucide-react"
import { Capacitor } from "@capacitor/core"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

/** O que cada QR do Aprisco carrega */
export type LidoQR = { tipo: "etiqueta"; codigo: string; criancaId: string } | { tipo: "familia"; responsavelId: string }

export const qrFamilia = (responsavelId: string) => `APRISCO-FAMILIA:${responsavelId}`

export function interpretarQR(texto: string): LidoQR | null {
  const t = texto.trim()
  const etiqueta = /^APRISCO:([A-Z0-9]{4}):([0-9a-f-]{36})$/i.exec(t)
  if (etiqueta) return { tipo: "etiqueta", codigo: etiqueta[1].toUpperCase(), criancaId: etiqueta[2] }
  const familia = /^APRISCO-FAMILIA:([0-9a-f-]{36})$/i.exec(t)
  if (familia) return { tipo: "familia", responsavelId: familia[1] }
  return null
}

type Fonte = HTMLVideoElement | HTMLCanvasElement | ImageBitmap
type Decodificador = (fonte: Fonte, largura: number, altura: number) => Promise<string | null>

/**
 * Leitor de QR: usa o leitor nativo do Android/Chrome (BarcodeDetector), que é rápido e leve,
 * e só cai para o jsQR (JavaScript puro) onde ele não existe.
 */
async function criarDecodificador(): Promise<Decodificador> {
  const BD = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): { detect(f: Fonte): Promise<{ rawValue: string }[]> }; getSupportedFormats?(): Promise<string[]> } }).BarcodeDetector
  if (BD) {
    try {
      const formatos = (await BD.getSupportedFormats?.()) ?? ["qr_code"]
      if (formatos.includes("qr_code")) {
        const det = new BD({ formats: ["qr_code"] })
        return async (fonte) => (await det.detect(fonte))[0]?.rawValue ?? null
      }
    } catch {
      /* cai para o jsQR */
    }
  }
  const { default: jsQR } = await import("jsqr")
  const canvas = document.createElement("canvas")
  const g = canvas.getContext("2d", { willReadFrequently: true })!
  return async (fonte, largura, altura) => {
    // área central quadrada, reduzida: bem mais leve em celular simples
    const lado = Math.min(largura, altura)
    const alvo = Math.min(lado, 480)
    canvas.width = alvo
    canvas.height = alvo
    g.drawImage(fonte as CanvasImageSource, (largura - lado) / 2, (altura - lado) / 2, lado, lado, 0, 0, alvo, alvo)
    const img = g.getImageData(0, 0, alvo, alvo)
    return jsQR(img.data, alvo, alvo, { inversionAttempts: "attemptBoth" })?.data ?? null
  }
}

type Problema = "negado" | "sem-camera" | "ocupada" | "inseguro" | "outro"

function explicar(p: Problema) {
  const noApp = Capacitor.isNativePlatform()
  switch (p) {
    case "negado":
      return {
        titulo: "A câmera está bloqueada",
        passos: noApp
          ? "No celular, abra Configurações → Apps → Aprisco → Permissões → Câmera → Permitir. Depois toque em Tentar de novo."
          : "Toque no cadeado (ou nos três pontinhos) ao lado do endereço do site → Permissões → Câmera → Permitir. Depois toque em Tentar de novo.",
      }
    case "sem-camera":
      return { titulo: "Nenhuma câmera encontrada", passos: "Use um celular com câmera, ou tire uma foto do QR." }
    case "ocupada":
      return { titulo: "A câmera está em uso", passos: "Feche outros apps que estejam usando a câmera e toque em Tentar de novo." }
    case "inseguro":
      return { titulo: "Câmera indisponível aqui", passos: "Abra o Aprisco pelo app ou pelo endereço com https." }
    default:
      return { titulo: "Não deu para abrir a câmera", passos: "Toque em Tentar de novo ou tire uma foto do QR." }
  }
}

function problemaDe(e: unknown): Problema {
  const nome = (e as { name?: string })?.name ?? ""
  if (nome === "NotAllowedError" || nome === "SecurityError" || nome === "PermissionDeniedError") return "negado"
  if (nome === "NotFoundError" || nome === "OverconstrainedError" || nome === "DevicesNotFoundError") return "sem-camera"
  if (nome === "NotReadableError" || nome === "TrackStartError" || nome === "AbortError") return "ocupada"
  return "outro"
}

/** Abre a câmera traseira e devolve o primeiro QR do Aprisco que encontrar */
export function LeitorQR({ aberto, setAberto, titulo, texto, aoLer }: {
  aberto: boolean
  setAberto: (v: boolean) => void
  titulo: string
  texto: string
  aoLer: (lido: LidoQR) => void
}) {
  const [estado, setEstado] = useState<"abrindo" | "lendo" | "erro">("abrindo")
  const [problema, setProblema] = useState<Problema>("outro")
  const [aviso, setAviso] = useState("")
  const [tentativa, setTentativa] = useState(0)
  const [fluxo, setFluxo] = useState<MediaStream | null>(null)
  const [lendoFoto, setLendoFoto] = useState(false)
  const aoLerRef = useRef(aoLer)
  aoLerRef.current = aoLer
  const decodificador = useRef<Promise<Decodificador> | null>(null)
  const obterDecodificador = () => (decodificador.current ??= criarDecodificador())

  const entregar = useCallback((texto: string | null) => {
    if (!texto) return false
    const lido = interpretarQR(texto)
    if (!lido) {
      setAviso("Esse QR não é do Aprisco.")
      return false
    }
    navigator.vibrate?.(60)
    aoLerRef.current(lido)
    setAberto(false)
    return true
  }, [setAberto])

  // Liga a câmera
  useEffect(() => {
    if (!aberto) return
    let cancelado = false
    let midia: MediaStream | null = null
    setEstado("abrindo")
    setAviso("")
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: window.isSecureContext ? "NotFoundError" : "Inseguro" })
        void obterDecodificador()
        midia = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        if (cancelado) return midia.getTracks().forEach((t) => t.stop())
        setFluxo(midia)
      } catch (e) {
        if (cancelado) return
        setProblema((e as { name?: string })?.name === "Inseguro" ? "inseguro" : problemaDe(e))
        setEstado("erro")
      }
    })()
    return () => {
      cancelado = true
      midia?.getTracks().forEach((t) => t.stop())
      setFluxo(null)
    }
  }, [aberto, tentativa])  

  // Liga o vídeo à câmera assim que os dois existem (o vídeo pode aparecer depois, por causa da animação da janela)
  const [video, setVideo] = useState<HTMLVideoElement | null>(null)
  useEffect(() => {
    if (!video || !fluxo) return
    let parado = false
    let espera = 0
    video.srcObject = fluxo
    video.play().catch(() => {})
    ;(async () => {
      const decodificar = await obterDecodificador()
      if (parado) return
      setEstado("lendo")
      // Lê ~8 vezes por segundo (não a cada quadro): o celular não esquenta nem trava
      const ler = async () => {
        if (parado) return
        if (video.readyState >= 2 && video.videoWidth) {
          try {
            if (entregar(await decodificar(video, video.videoWidth, video.videoHeight))) return
          } catch {
            /* quadro ruim, tenta o próximo */
          }
        }
        if (!parado) espera = window.setTimeout(ler, 120)
      }
      void ler()
    })()
    return () => {
      parado = true
      clearTimeout(espera)
    }
  }, [video, fluxo, entregar])  

  // Plano B: tirar uma foto do QR (abre a câmera do próprio celular)
  const lerFoto = async (arquivo: File | undefined) => {
    if (!arquivo) return
    setLendoFoto(true)
    setAviso("")
    try {
      const bmp = await createImageBitmap(arquivo)
      const decodificar = await obterDecodificador()
      const achou = entregar(await decodificar(bmp, bmp.width, bmp.height))
      bmp.close()
      if (!achou) setAviso((a) => a || "Não achei um QR nessa foto. Tente de mais perto, com o QR inteiro e sem reflexo.")
    } catch {
      setAviso("Não consegui ler essa foto.")
    } finally {
      setLendoFoto(false)
    }
  }

  const info = explicar(problema)

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{titulo}</DialogTitle>
          <DialogDescription>{texto}</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-neutral-950 [container-type:size]">
          <video ref={setVideo} playsInline muted autoPlay className="size-full object-cover" />
          {estado === "lendo" && (
            <>
              <div className="pointer-events-none absolute inset-[14%] rounded-3xl border-[3px] border-white/85 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
              <div className="leitor-linha pointer-events-none absolute inset-x-[16%] top-[16%] h-0.5 rounded-full bg-sun shadow-[0_0_12px_2px] shadow-sun" />
            </>
          )}
          {estado === "abrindo" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-white/80">
              <Loader2 className="size-8 animate-spin" />
              Abrindo a câmera…
            </div>
          )}
          {estado === "erro" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
              <CameraOff className="size-9 text-white/80" />
              <div className="font-display text-lg font-bold">{info.titulo}</div>
              <p className="text-sm text-white/80">{info.passos}</p>
              {problema !== "sem-camera" && problema !== "inseguro" && (
                <Button size="sm" variant="secondary" className="mt-1 rounded-xl" onClick={() => setTentativa((n) => n + 1)}>
                  <RotateCcw /> Tentar de novo
                </Button>
              )}
            </div>
          )}
        </div>
        {aviso && <p className="text-center text-sm font-medium text-warning">{aviso}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => setAberto(false)}>Cancelar</Button>
          <Button asChild variant="secondary" className="rounded-xl">
            <label>
              {lendoFoto ? <Loader2 className="animate-spin" /> : <Camera />} Foto do QR
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { void lerFoto(e.target.files?.[0]); e.target.value = "" }} />
            </label>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
