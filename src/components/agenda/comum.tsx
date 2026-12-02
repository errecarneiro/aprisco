import type { CSSProperties } from "react"
import { useIgrejaAtual } from "@/lib/store"
import { TIPOS_EVENTO_PADRAO } from "@/lib/types"

/** Cores dos tipos de evento, na ordem configurada pela igreja */
export const PALETA = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#0ea5e9", "#8b5cf6", "#ef4444", "#14b8a6"]

export function useTiposEvento() {
  const igreja = useIgrejaAtual()
  return igreja?.tipos_evento?.length ? igreja.tipos_evento : TIPOS_EVENTO_PADRAO
}

export function corDoTipo(tipos: string[], t: string) {
  const i = tipos.indexOf(t)
  return PALETA[(i < 0 ? [...t].reduce((n, ch) => n + ch.charCodeAt(0), 0) : i) % PALETA.length]
}

/** Fundo suave + texto legível no claro e no escuro */
export const estiloSuave = (cor: string): CSSProperties => ({
  background: `color-mix(in oklab, ${cor} 15%, transparent)`,
  color: `color-mix(in oklab, ${cor} 68%, var(--foreground))`,
})

export const estiloCheio = (cor: string): CSSProperties => ({
  background: `linear-gradient(150deg, ${cor}, color-mix(in oklab, ${cor} 78%, black))`,
  color: "white",
})
