import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Camera, Check, ImagePlus, RefreshCw, ScanFace, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { prepararFoto } from "@/lib/imagem"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"

type Etapa = "inicio" | "camera" | "pronta"

/**
 * Foto do rosto: selfie com guia animado (oval, contagem 3-2-1 e flash) ou foto da galeria.
 * Devolve um JPEG quadrado de até 640px.
 */
export function CapturaRosto({ fotoAtual, aoEscolher, className }: { fotoAtual?: string | null; aoEscolher: (foto: Blob | null) => void; className?: string }) {
  const [etapa, setEtapa] = useState<Etapa>("inicio")
  const [previa, setPrevia] = useState<string | null>(null)
  const [contagem, setContagem] = useState<number | null>(null)
  const [flash, setFlash] = useState(false)
  const [pronto, setPronto] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const fluxo = useRef<MediaStream | null>(null)
  const galeria = useRef<HTMLInputElement>(null)

  const parar = () => {
    fluxo.current?.getTracks().forEach((t) => t.stop())
    fluxo.current = null
    setPronto(false)
  }
  useEffect(() => parar, [])
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa) }, [previa])

  /** Liga a câmera no vídeo (o vídeo pode aparecer antes ou depois da câmera abrir, por causa da animação) */
  const ligar = (el: HTMLVideoElement | null) => {
    video.current = el
    if (!el || !fluxo.current || el.srcObject === fluxo.current) return
    el.srcObject = fluxo.current
    void el.play().then(() => setPronto(true)).catch(() => setPronto(true))
  }

  const usar = (b: Blob) => {
    setPrevia(URL.createObjectURL(b))
    setEtapa("pronta")
    aoEscolher(b)
  }

  const abrirCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Este aparelho não deixa abrir a câmera aqui. Escolha uma foto da galeria.")
      return galeria.current?.click()
    }
    setEtapa("camera")
    try {
      const m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      fluxo.current = m
      ligar(video.current)
    } catch {
      parar()
      setEtapa(previa ? "pronta" : "inicio")
      toast.error("Não consegui abrir a câmera. Libere o acesso à câmera ou escolha uma foto da galeria.")
    }
  }

  const fotografar = async () => {
    for (const n of [3, 2, 1]) {
      setContagem(n)
      await new Promise((r) => setTimeout(r, 700))
    }
    setContagem(null)
    const v = video.current
    if (!v || !v.videoWidth) return
    setFlash(true)
    setTimeout(() => setFlash(false), 280)
    const lado = Math.min(v.videoWidth, v.videoHeight)
    const canvas = document.createElement("canvas")
    canvas.width = lado
    canvas.height = lado
    const g = canvas.getContext("2d")!
    // espelhado, igual ao que a pessoa viu na tela
    g.translate(lado, 0)
    g.scale(-1, 1)
    g.drawImage(v, (v.videoWidth - lado) / 2, (v.videoHeight - lado) / 2, lado, lado, 0, 0, lado, lado)
    const bruto = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.92))
    parar()
    if (!bruto) return toast.error("Não consegui tirar a foto. Tente de novo.")
    usar(await prepararFoto(new File([bruto], "rosto.jpg", { type: "image/jpeg" })))
  }

  const mostrar = previa ?? fotoAtual ?? null

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div className="relative size-64 max-w-full">
        <AnimatePresence mode="wait">
          {etapa === "camera" ? (
            <motion.div key="cam" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={mola} className="absolute inset-0 overflow-hidden rounded-[2.5rem] bg-black shadow-xl">
              <video ref={ligar} playsInline muted className="size-full scale-x-[-1] object-cover" />
              {/* guia do rosto */}
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
                <defs>
                  <mask id="oval-rosto">
                    <rect width="100" height="100" fill="white" />
                    <ellipse cx="50" cy="47" rx="27" ry="34" fill="black" />
                  </mask>
                </defs>
                <rect width="100" height="100" fill="black" opacity="0.45" mask="url(#oval-rosto)" />
                <motion.ellipse
                  cx="50" cy="47" rx="27" ry="34" fill="none" stroke="white" strokeWidth="1.2" strokeDasharray="4 3" strokeLinecap="round"
                  animate={{ strokeDashoffset: [0, -14] }} transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                />
                {pronto && contagem === null && (
                  <motion.line
                    x1="27" x2="73" stroke="var(--primary)" strokeWidth="0.8" strokeLinecap="round" opacity="0.9"
                    animate={{ y1: [18, 76, 18], y2: [18, 76, 18] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}
              </svg>
              {!pronto && <div className="absolute inset-0 grid place-items-center text-sm text-white/80">Abrindo a câmera…</div>}
              <AnimatePresence>
                {contagem !== null && (
                  <motion.span key={contagem} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0 grid place-items-center font-display text-7xl font-extrabold text-white drop-shadow-lg">
                    {contagem}
                  </motion.span>
                )}
              </AnimatePresence>
              <AnimatePresence>{flash && <motion.div initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-white" />}</AnimatePresence>
            </motion.div>
          ) : mostrar ? (
            <motion.div key={mostrar} initial={{ opacity: 0, scale: 0.85, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={mola} className="absolute inset-0">
              <img src={mostrar} alt="Sua foto" className="size-full rounded-[2.5rem] object-cover shadow-xl ring-4 ring-background" />
              {etapa === "pronta" && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...mola, delay: 0.15 }} className="absolute -bottom-2 -right-2 grid size-12 place-items-center rounded-2xl bg-success text-white shadow-lg ring-4 ring-background">
                  <Check className="size-6" strokeWidth={3} />
                </motion.span>
              )}
            </motion.div>
          ) : (
            <motion.div key="vazio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 grid place-items-center rounded-[2.5rem] border-2 border-dashed border-primary/30 bg-primary/5">
              <motion.span aria-hidden className="absolute inset-6 rounded-[2rem] border-2 border-primary/25" animate={{ scale: [1, 1.06, 1], opacity: [0.6, 0.15, 0.6] }} transition={{ duration: 2.4, repeat: Infinity }} />
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="text-primary">
                <ScanFace className="size-20" strokeWidth={1.4} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {etapa === "camera" ? (
        <div className="flex items-center gap-3">
          <Button type="button" variant="ghost" size="icon" className="size-12 rounded-2xl" aria-label="Fechar câmera" onClick={() => { parar(); setEtapa(previa ? "pronta" : "inicio") }}><X /></Button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            disabled={!pronto || contagem !== null}
            onClick={() => void fotografar()}
            aria-label="Tirar foto"
            className="relative grid size-[72px] place-items-center rounded-full bg-white shadow-xl ring-4 ring-primary/40 disabled:opacity-50"
          >
            <span className="size-14 rounded-full bg-marca" />
          </motion.button>
          <span className="size-12" />
        </div>
      ) : (
        <div className="grid w-full gap-2 sm:grid-cols-2">
          <Button type="button" className="h-11 rounded-xl" onClick={() => void abrirCamera()}>
            {mostrar ? <RefreshCw /> : <Camera />} {mostrar ? "Tirar outra" : "Tirar selfie"}
          </Button>
          <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={() => galeria.current?.click()}><ImagePlus /> Da galeria</Button>
        </div>
      )}
      {etapa === "camera" && <p className="text-center text-sm text-muted-foreground">Centralize o rosto no oval, com boa luz. A foto sai depois do 3, 2, 1.</p>}

      <input
        ref={galeria}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={async (e) => {
          const arq = e.target.files?.[0]
          e.target.value = ""
          if (!arq) return
          try { usar(await prepararFoto(arq)) } catch { toast.error("Esse arquivo não é uma foto.") }
        }}
      />
    </div>
  )
}
