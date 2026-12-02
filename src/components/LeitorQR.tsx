import { useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import { CameraOff, Loader2 } from "lucide-react"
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

/** Abre a câmera traseira e devolve o primeiro QR do Aprisco que encontrar */
export function LeitorQR({ aberto, setAberto, titulo, texto, aoLer }: {
  aberto: boolean
  setAberto: (v: boolean) => void
  titulo: string
  texto: string
  aoLer: (lido: LidoQR) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<"abrindo" | "lendo" | "erro">("abrindo")
  const [aviso, setAviso] = useState("")
  const aoLerRef = useRef(aoLer)
  aoLerRef.current = aoLer

  useEffect(() => {
    if (!aberto) return
    let fluxo: MediaStream | null = null
    let quadro = 0
    let parado = false
    setEstado("abrindo")
    setAviso("")
    ;(async () => {
      try {
        const [{ default: jsQR }, midia] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }),
        ])
        fluxo = midia
        if (parado || !video.current) return midia.getTracks().forEach((t) => t.stop())
        video.current.srcObject = midia
        await video.current.play()
        setEstado("lendo")
        const canvas = document.createElement("canvas")
        const g = canvas.getContext("2d", { willReadFrequently: true })
        const ler = () => {
          if (parado) return
          const v = video.current
          if (v && g && v.videoWidth) {
            // lê uma área central menor: mais rápido no celular
            const lado = Math.min(v.videoWidth, v.videoHeight, 720)
            canvas.width = lado
            canvas.height = lado
            g.drawImage(v, (v.videoWidth - lado) / 2, (v.videoHeight - lado) / 2, lado, lado, 0, 0, lado, lado)
            const img = g.getImageData(0, 0, lado, lado)
            const achado = jsQR(img.data, lado, lado, { inversionAttempts: "dontInvert" })
            if (achado?.data) {
              const lido = interpretarQR(achado.data)
              if (lido) {
                navigator.vibrate?.(60)
                aoLerRef.current(lido)
                setAberto(false)
                return
              }
              setAviso("Esse QR não é do Aprisco.")
            }
          }
          quadro = requestAnimationFrame(ler)
        }
        quadro = requestAnimationFrame(ler)
      } catch {
        if (!parado) setEstado("erro")
      }
    })()
    return () => {
      parado = true
      cancelAnimationFrame(quadro)
      fluxo?.getTracks().forEach((t) => t.stop())
    }
  }, [aberto, setAberto])

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{titulo}</DialogTitle>
          <DialogDescription>{texto}</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-950">
          <video ref={video} playsInline muted className="size-full object-cover" />
          {estado === "lendo" && (
            <>
              <div className="pointer-events-none absolute inset-[14%] rounded-3xl border-[3px] border-white/85 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
              <motion.div
                className="pointer-events-none absolute inset-x-[16%] h-0.5 rounded-full bg-sun shadow-[0_0_12px_2px] shadow-sun"
                initial={{ top: "16%" }}
                animate={{ top: ["16%", "84%", "16%"] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              />
            </>
          )}
          {estado === "abrindo" && (
            <div className="absolute inset-0 grid place-items-center text-white/80"><Loader2 className="size-8 animate-spin" /></div>
          )}
          {estado === "erro" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-white/90">
              <CameraOff className="size-8" />
              Não deu para abrir a câmera. Libere o acesso à câmera para este site nas configurações do navegador.
            </div>
          )}
        </div>
        {aviso && <p className="text-center text-sm font-medium text-warning">{aviso}</p>}
        <Button variant="outline" className="rounded-xl" onClick={() => setAberto(false)}>Cancelar</Button>
      </DialogContent>
    </Dialog>
  )
}
