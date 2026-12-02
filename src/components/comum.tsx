import { animate, motion, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Accessibility, Camera, Loader2, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { cascata, mola, sobe } from "@/lib/motion"
import { fmtHora, iniciais } from "@/lib/format"
import { useApp } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { prepararFoto } from "@/lib/imagem"
import type { Checkin, Crianca } from "@/lib/types"

export function NumeroAnimado({ valor, formato = (n: number) => String(Math.round(n)), className }: {
  valor: number
  formato?: (n: number) => string
  className?: string
}) {
  const reduzir = useReducedMotion()
  const anterior = useRef(0)
  const [atual, setAtual] = useState(reduzir ? valor : 0)
  useEffect(() => {
    if (reduzir) { setAtual(valor); anterior.current = valor; return }
    const c = animate(anterior.current, valor, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: setAtual })
    anterior.current = valor
    return () => c.stop()
  }, [valor, reduzir])
  return <span className={cn("tabular", className)}>{formato(atual)}</span>
}

export function Cascata({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "ul" }) {
  const M = as === "ul" ? motion.ul : motion.div
  return (
    <M variants={cascata} initial="oculto" animate="visivel" className={className}>
      {children}
    </M>
  )
}

export function ItemCascata({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" }) {
  const M = as === "li" ? motion.li : motion.div
  return (
    <M variants={sobe} className={className}>
      {children}
    </M>
  )
}

export function AvatarCrianca({ crianca, className }: { crianca: Crianca; className?: string }) {
  return <Foto caminho={crianca.foto} nome={crianca.nome} cor={crianca.cor} className={className} />
}

/** Foto da pessoa; sem foto, mostra as iniciais sobre a cor */
export function Foto({ caminho, nome, cor = "#6366f1", className }: { caminho?: string | null; nome: string; cor?: string; className?: string }) {
  const url = useApp((s) => (caminho ? s.fotos[caminho] : undefined))
  const [falhou, setFalhou] = useState(false)
  useEffect(() => setFalhou(false), [url])
  return (
    <div
      className={cn("relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-2xl font-display text-sm font-bold text-white shadow-sm", className)}
      style={{ background: `linear-gradient(140deg, ${cor}, color-mix(in oklab, ${cor} 70%, black))` }}
      aria-hidden
    >
      {iniciais(nome)}
      {url && !falhou && (
        <motion.img
          key={url}
          src={url}
          alt=""
          // guardada no aparelho (blob:) já aparece pronta; só a que vem da internet surge suave
          initial={url.startsWith("blob:") ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          onError={() => setFalhou(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  )
}

/** Envolve um elemento: tocar abre a câmera/galeria e envia a foto */
export function TrocarFoto({ tipo, id, children, className }: { tipo: "c" | "r"; id: string; children: ReactNode; className?: string }) {
  const enviarFoto = useApp((s) => s.enviarFoto)
  const [enviando, setEnviando] = useState(false)
  return (
    <label className={cn("group relative block cursor-pointer", className)} title="Trocar foto">
      {children}
      <span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-md transition-transform group-hover:scale-110">
        {enviando ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}
      </span>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={enviando}
        onChange={async (e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ""
          if (!arquivo) return
          setEnviando(true)
          try {
            await enviarFoto(tipo, id, await prepararFoto(arquivo))
            toast.success("Foto atualizada")
          } catch (err) {
            toast.error(mensagemErro(err))
          } finally {
            setEnviando(false)
          }
        }}
      />
    </label>
  )
}

export function CabecalhoPagina({ titulo, descricao, acoes, selo, icone }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode; selo?: ReactNode; icone?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {icone && (
          <motion.div
            initial={{ scale: 0.6, rotate: -10, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 22 }}
            className="relative hidden size-14 shrink-0 place-items-center overflow-hidden rounded-[20px] bg-marca text-white shadow-lg shadow-primary/30 sm:grid [&_svg]:size-6"
          >
            <span aria-hidden className="absolute -right-3 -top-3 size-8 rounded-full bg-sun/50 blur-md" />
            <span className="relative">{icone}</span>
          </motion.div>
        )}
        <div className="min-w-0">
          {selo}
          <h1 className="text-2xl font-extrabold md:text-[2rem] md:leading-tight">{titulo}</h1>
          {descricao && <p className="mt-1 text-muted-foreground">{descricao}</p>}
        </div>
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  )
}

export function SeloExemplo({ children = "Dados de exemplo" }: { children?: ReactNode }) {
  return (
    <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-sun px-2.5 py-0.5 text-xs font-semibold text-sun-foreground">
      <span className="size-1.5 rounded-full bg-sun" /> {children}
    </span>
  )
}

/** Alergia e diagnóstico: selo pequeno nas listas, aviso completo na ficha */
export function AlertaAlergia({ crianca, compacto }: { crianca: Crianca; compacto?: boolean }) {
  if (!crianca.alergias && !crianca.diagnostico) return null
  if (compacto)
    return (
      <>
        {crianca.alergias && (
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-xs font-semibold text-destructive">
            <TriangleAlert className="size-3 shrink-0" /> <span className="truncate">{crianca.alergias}</span>
          </span>
        )}
        {crianca.diagnostico && (
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-xs font-semibold text-primary" title={`Diagnóstico: ${crianca.diagnostico}`}>
            <Accessibility className="size-3 shrink-0" /> <span className="truncate">{crianca.diagnostico}</span>
          </span>
        )}
      </>
    )
  return (
    <div className="flex flex-col gap-2">
      {crianca.alergias && (
        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/8 px-3 py-2.5 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div>Alergia a <b className="text-destructive">{crianca.alergias}</b></div>
        </div>
      )}
      {crianca.diagnostico && (
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/8 px-3 py-2.5 text-sm">
          <Accessibility className="mt-0.5 size-4 shrink-0 text-primary" />
          <div>Diagnóstico: <b className="text-primary">{crianca.diagnostico}</b></div>
        </div>
      )}
    </div>
  )
}

/** Etiqueta de segurança — sempre fundo branco para impressão e leitura do QR */
export function EtiquetaSeguranca({ checkin, crianca }: { checkin: Checkin; crianca: Crianca }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-neutral-300 bg-white p-4 text-neutral-900 shadow-sm">
      <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: crianca.cor }} />
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="rounded-xl bg-white p-1.5 ring-1 ring-neutral-200">
          <QRCodeSVG value={`APRISCO:${checkin.codigo}:${checkin.criancaId}`} size={124} level="M" />
        </div>
        <div className="min-w-0 text-center sm:text-left">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">Código de retirada</div>
          <div className="font-mono text-4xl font-bold tracking-[0.18em]">{checkin.codigo}</div>
          <div className="mt-1 font-semibold">{crianca.nome}</div>
          <div className="text-sm text-neutral-600">
            {checkin.sala} · entrada {fmtHora(checkin.entrada)}
          </div>
          {crianca.alergias && (
            <div className="mt-1 text-sm font-bold uppercase text-red-700">Alergia: {crianca.alergias}</div>
          )}
        </div>
      </div>
    </div>
  )
}

export function Vazio({ icone, titulo, texto, acao }: { icone: ReactNode; titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-warm text-muted-foreground">{icone}</div>
      <div className="font-display font-bold">{titulo}</div>
      {texto && <p className="max-w-xs text-sm text-muted-foreground">{texto}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </motion.div>
  )
}

/** Liga/desliga */
export function Interruptor({ ligado, aoMudar, rotulo, pequeno }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string; pequeno?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={(e) => { e.preventDefault(); aoMudar(!ligado) }}
      className={cn("relative shrink-0 rounded-full transition-colors", pequeno ? "h-5 w-9" : "h-7 w-12", ligado ? "bg-success" : "bg-muted-foreground/30")}
    >
      <motion.span layout transition={mola} className={cn("absolute rounded-full bg-white shadow-sm", pequeno ? "top-0.5 size-4" : "top-1 size-5", ligado ? (pequeno ? "right-0.5" : "right-1") : pequeno ? "left-0.5" : "left-1")} />
    </button>
  )
}
