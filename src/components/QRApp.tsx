import { useRef, useState } from "react"
import { motion } from "motion/react"
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react"
import { Check, ImageDown, Link2, Share2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { LINK_BAIXAR } from "@/lib/versaoApp"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"

const TEXTO_CONVITE = "Baixe o app Aprisco da nossa igreja (Android). É só abrir o link e instalar:"

/** QR que leva para a página de download do Aprisco (nunca para o GitHub) */
export function QRDoApp({ tamanho = 168, className }: { tamanho?: number; className?: string }) {
  return (
    <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={mola} className={cn("shrink-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-neutral-200", className)}>
      <QRCodeSVG value={LINK_BAIXAR} size={tamanho} level="M" fgColor="#23265e" imageSettings={{ src: "/icon.svg", height: tamanho * 0.2, width: tamanho * 0.2, excavate: true }} />
    </motion.div>
  )
}

/** Monta uma imagem bonita para imprimir ou mandar no grupo: título, QR grande e o endereço */
async function gerarImagem(qr: HTMLCanvasElement) {
  await document.fonts?.ready
  const L = 1080
  const A = 1440
  const c = document.createElement("canvas")
  c.width = L
  c.height = A
  const g = c.getContext("2d")!
  const fonte = (peso: number, px: number) => `${peso} ${px}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`

  // fundo creme e faixa da marca
  g.fillStyle = "#fbf9f4"
  g.fillRect(0, 0, L, A)
  const faixa = g.createLinearGradient(0, 0, L, 420)
  faixa.addColorStop(0, "#6a5ce0")
  faixa.addColorStop(1, "#3b3f9c")
  g.fillStyle = faixa
  g.fillRect(0, 0, L, 460)
  const sol = g.createRadialGradient(L - 120, 40, 0, L - 120, 40, 380)
  sol.addColorStop(0, "rgba(255,200,92,.55)")
  sol.addColorStop(1, "rgba(255,200,92,0)")
  g.fillStyle = sol
  g.fillRect(0, 0, L, 460)

  // logo (a casinha do Aprisco)
  g.save()
  g.translate(L / 2 - 60, 70)
  g.fillStyle = "rgba(255,255,255,.16)"
  g.beginPath()
  g.roundRect(0, 0, 120, 120, 36)
  g.fill()
  g.scale(120 / 32, 120 / 32)
  g.lineWidth = 2.6
  g.lineCap = "round"
  g.lineJoin = "round"
  g.strokeStyle = "#fff"
  g.stroke(new Path2D("M7 24V14.5L16 8l9 6.5V24"))
  g.strokeStyle = "#ffc95c"
  g.stroke(new Path2D("M12.5 24v-5h7v5"))
  g.restore()

  g.textAlign = "center"
  g.fillStyle = "#fff"
  g.font = fonte(800, 84)
  g.fillText("App Aprisco", L / 2, 300)
  g.font = fonte(500, 38)
  g.fillStyle = "rgba(255,255,255,.85)"
  g.fillText("Crianças, check-in e agenda da igreja", L / 2, 370)

  // cartão branco com o QR
  const lado = 640
  const x = (L - lado) / 2 - 50
  const y = 540
  g.shadowColor = "rgba(35,38,94,.18)"
  g.shadowBlur = 50
  g.shadowOffsetY = 18
  g.fillStyle = "#fff"
  g.beginPath()
  g.roundRect(x, y, lado + 100, lado + 100, 56)
  g.fill()
  g.shadowColor = "transparent"
  g.drawImage(qr, x + 50, y + 50, lado, lado)

  g.fillStyle = "#23265e"
  g.font = fonte(800, 46)
  g.fillText("Aponte a câmera do celular", L / 2, y + lado + 190)
  g.font = fonte(500, 34)
  g.fillStyle = "#5b5f80"
  g.fillText("Android: o app começa a baixar na hora", L / 2, y + lado + 245)
  g.fillStyle = "#3b3f9c"
  g.font = fonte(700, 34)
  g.fillText(LINK_BAIXAR.replace(/^https:\/\//, ""), L / 2, A - 60)

  return new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error("imagem"))), "image/png"))
}

/** Compartilhar o link (WhatsApp, grupos...) e salvar o QR em imagem para imprimir */
export function CompartilharApp({ className }: { className?: string }) {
  const qr = useRef<HTMLCanvasElement>(null)
  const [copiado, setCopiado] = useState(false)
  const [gerando, setGerando] = useState(false)

  const compartilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "App Aprisco", text: TEXTO_CONVITE, url: LINK_BAIXAR })
        return
      } catch (e) {
        if ((e as Error).name === "AbortError") return
      }
    }
    try {
      await navigator.clipboard.writeText(`${TEXTO_CONVITE} ${LINK_BAIXAR}`)
      setCopiado(true)
      toast.success("Link copiado. É só colar no WhatsApp.")
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      toast.message(LINK_BAIXAR)
    }
  }

  const salvarImagem = async () => {
    if (!qr.current) return
    setGerando(true)
    try {
      const blob = await gerarImagem(qr.current)
      const arquivo = new File([blob], "aprisco-qr.png", { type: "image/png" })
      // no celular, oferece mandar direto (WhatsApp, galeria...); no computador, baixa a imagem
      if (navigator.canShare?.({ files: [arquivo] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
        await navigator.share({ files: [arquivo], title: "App Aprisco", text: TEXTO_CONVITE }).catch(() => {})
      } else {
        const url = URL.createObjectURL(blob)
        const a = Object.assign(document.createElement("a"), { href: url, download: "aprisco-qr.png" })
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 2000)
        toast.success("Imagem salva: aprisco-qr.png")
      }
    } catch {
      toast.error("Não deu para gerar a imagem.")
    } finally {
      setGerando(false)
    }
  }

  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <Button type="button" variant="outline" className="rounded-xl" onClick={() => void compartilhar()}>
        {copiado ? <Check /> : "share" in navigator ? <Share2 /> : <Link2 />} {copiado ? "Copiado" : "Compartilhar"}
      </Button>
      <Button type="button" variant="outline" className="rounded-xl" disabled={gerando} onClick={() => void salvarImagem()}>
        <ImageDown /> QR para imprimir
      </Button>
      <QRCodeCanvas ref={qr} value={LINK_BAIXAR} size={640} level="M" fgColor="#23265e" marginSize={0} className="hidden" aria-hidden />
    </div>
  )
}
