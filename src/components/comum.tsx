import { animate, motion, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { QRCodeSVG } from "qrcode.react"
import { TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"
import { cascata, sobe } from "@/lib/motion"
import { fmtHora, iniciais } from "@/lib/format"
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
  return (
    <div
      className={cn("grid size-11 shrink-0 place-items-center rounded-2xl font-display text-sm font-bold text-white shadow-sm", className)}
      style={{ background: `linear-gradient(140deg, ${crianca.cor}, color-mix(in oklab, ${crianca.cor} 70%, black))` }}
      aria-hidden
    >
      {iniciais(crianca.nome)}
    </div>
  )
}

export function CabecalhoPagina({ titulo, descricao, acoes, selo }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode; selo?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {selo}
        <h1 className="text-2xl font-extrabold md:text-3xl">{titulo}</h1>
        {descricao && <p className="mt-1 text-muted-foreground">{descricao}</p>}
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

export function AlertaAlergia({ crianca, compacto }: { crianca: Crianca; compacto?: boolean }) {
  if (!crianca.alergias) return null
  if (compacto)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-xs font-semibold text-destructive">
        <TriangleAlert className="size-3" /> {crianca.alergias}
      </span>
    )
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/8 px-3 py-2.5 text-sm">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div>
        Alergia a <b className="text-destructive">{crianca.alergias}</b>
      </div>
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
