import { useEffect, useMemo, useRef } from "react"
import { motion } from "motion/react"
import { CalendarPlus, Clock, MapPin, Repeat } from "lucide-react"
import { addDias, DIAS, hoje, isoData, MESES, MESES_LONGOS, parseData } from "@/lib/format"
import { fimEm, inicioGradeMes, inicioSemana, minutos, textoHorario, tituloDia, type Ocorrencia } from "@/lib/agenda"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { corDoTipo, estiloSuave, useTiposEvento } from "./comum"

type Comum = {
  ocorrencias: Ocorrencia[]
  abrir: (o: Ocorrencia) => void
  /** só a equipe cria */
  criar?: (data: string, hora?: string) => void
}


function porDia(ocorrencias: Ocorrencia[]) {
  const m = new Map<string, Ocorrencia[]>()
  for (const o of ocorrencias) m.set(o.data, [...(m.get(o.data) ?? []), o])
  return m
}

/* ---------------- Mês ---------------- */
export function VistaMes({ cursor, ocorrencias, abrir, criar, selecionado, selecionar }: Comum & { cursor: Date; selecionado: string; selecionar: (d: string) => void }) {
  const tipos = useTiposEvento()
  const inicio = inicioGradeMes(cursor)
  // 5 ou 6 semanas, conforme o mês
  const semanas = addDias(inicio, 35).getMonth() === cursor.getMonth() ? 6 : 5
  const dias = Array.from({ length: semanas * 7 }, (_, i) => addDias(inicio, i))
  const mapa = useMemo(() => porDia(ocorrencias), [ocorrencias])
  const hj = isoData(hoje())

  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      <div className="grid grid-cols-7 border-b bg-muted/40">
        {DIAS.map((d, i) => (
          <div key={d} className={cn("py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground", (i === 0) && "text-primary")}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {dias.map((d, i) => {
          const iso = isoData(d)
          const lista = mapa.get(iso) ?? []
          const foraDoMes = d.getMonth() !== cursor.getMonth()
          const ehHoje = iso === hj
          const sel = iso === selecionado
          return (
            <div
              key={iso}
              role="button"
              tabIndex={0}
              aria-label={`${tituloDia(iso)}: ${lista.length ? `${lista.length} evento${lista.length > 1 ? "s" : ""}` : "sem eventos"}`}
              onClick={() => selecionar(iso)}
              onDoubleClick={() => criar?.(iso)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selecionar(iso) } }}
              className={cn(
                "group relative flex min-h-[64px] cursor-pointer flex-col gap-1 border-b border-r p-1 outline-none transition-colors focus-visible:bg-primary/5 sm:min-h-[112px] sm:p-1.5",
                (i + 1) % 7 === 0 && "border-r-0",
                i >= dias.length - 7 && "border-b-0",
                foraDoMes && "bg-muted/30",
                sel ? "bg-primary/[0.06]" : "hover:bg-muted/50",
              )}
            >
              <div className="flex items-center justify-center sm:justify-between">
                <span className={cn(
                  "grid size-7 place-items-center rounded-full text-sm font-semibold tabular transition-colors",
                  ehHoje ? "bg-marca text-white shadow-md shadow-primary/30" : sel ? "bg-foreground text-background" : foraDoMes ? "text-muted-foreground/60" : "",
                )}>
                  {d.getDate()}
                </span>
                {criar && (
                  <button
                    type="button"
                    aria-label={`Novo evento em ${tituloDia(iso)}`}
                    onClick={(e) => { e.stopPropagation(); criar(iso) }}
                    className="hidden size-6 place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100 sm:grid"
                  >
                    <CalendarPlus className="size-3.5" />
                  </button>
                )}
              </div>
              {/* celular: bolinhas */}
              <div className="flex flex-wrap justify-center gap-0.5 sm:hidden">
                {lista.slice(0, 4).map((o) => <span key={o.chave} className="size-1.5 rounded-full" style={{ background: corDoTipo(tipos, o.evento.tipo) }} />)}
              </div>
              {/* computador: etiquetas */}
              <div className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                {lista.slice(0, 3).map((o) => (
                  <Etiqueta key={o.chave} o={o} cor={corDoTipo(tipos, o.evento.tipo)} abrir={abrir} />
                ))}
                {lista.length > 3 && (
                  <span className="px-1.5 text-[11px] font-semibold text-muted-foreground">+{lista.length - 3} mais</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Etiqueta({ o, cor, abrir }: { o: Ocorrencia; cor: string; abrir: (o: Ocorrencia) => void }) {
  const e = o.evento
  return (
    <motion.button
      type="button"
      whileHover={{ x: 1 }}
      onClick={(ev) => { ev.stopPropagation(); abrir(o) }}
      className={cn("flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] font-semibold leading-tight", e.diaTodo && "text-white")}
      style={e.diaTodo ? { background: cor } : estiloSuave(cor)}
      title={`${e.titulo} · ${textoHorario(e)}${e.local ? ` · ${e.local}` : ""}`}
    >
      {!e.diaTodo && <span className="shrink-0 tabular opacity-80">{e.hora}</span>}
      <span className="truncate">{e.titulo}</span>
    </motion.button>
  )
}

/** Lista de um dia (abaixo do mês no celular, ao lado no computador) */
export function ListaDoDia({ data, ocorrencias, abrir, criar }: Comum & { data: string }) {
  const tipos = useTiposEvento()
  const lista = ocorrencias.filter((o) => o.data === data)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{data === isoData(hoje()) ? "Hoje" : "Dia escolhido"}</div>
          <h3 className="font-display text-lg font-bold first-letter:uppercase">{tituloDia(data)}</h3>
        </div>
        {criar && (
          <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => criar(data)} aria-label="Novo evento nesse dia" className="grid size-10 place-items-center rounded-2xl bg-marca text-white shadow-md shadow-primary/30">
            <CalendarPlus className="size-[18px]" />
          </motion.button>
        )}
      </div>
      {lista.length === 0 && <p className="rounded-2xl border-2 border-dashed p-5 text-center text-sm text-muted-foreground">Nada marcado nesse dia.</p>}
      {lista.map((o, i) => <CartaoOcorrencia key={o.chave} o={o} cor={corDoTipo(tipos, o.evento.tipo)} abrir={abrir} i={i} />)}
    </div>
  )
}

function CartaoOcorrencia({ o, cor, abrir, i }: { o: Ocorrencia; cor: string; abrir: (o: Ocorrencia) => void; i: number }) {
  const e = o.evento
  const lotado = e.vagas > 0 && e.inscritos >= e.vagas
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: { ...mola, delay: Math.min(i * 0.04, 0.3) } }}
      whileHover={{ y: -2 }}
      onClick={() => abrir(o)}
      className="flex w-full items-stretch gap-3 overflow-hidden rounded-2xl border bg-card p-3 text-left shadow-sm"
    >
      <span className="w-1.5 shrink-0 rounded-full" style={{ background: cor }} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={estiloSuave(cor)}>{e.tipo}</span>
          {o.serieId && <Repeat className="size-3.5 text-muted-foreground" aria-label="Se repete" />}
          {e.vagas > 0 && <span className={cn("text-[11px] font-semibold", lotado ? "text-destructive" : "text-success")}>{lotado ? "Lotado" : `${e.vagas - e.inscritos} vagas`}</span>}
        </span>
        <span className="mt-1 block truncate font-semibold">{e.titulo}</span>
        <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Clock className="size-3" />{textoHorario(e)}</span>
          {e.local && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{e.local}</span>}
        </span>
      </span>
    </motion.button>
  )
}

/* ---------------- Semana ---------------- */
const ALTURA_HORA = 48

/** Distribui eventos que se sobrepõem lado a lado */
function arrumar(lista: Ocorrencia[]) {
  const itens = lista
    .filter((o) => !o.evento.diaTodo)
    .map((o) => ({ o, ini: minutos(o.evento.hora), fim: Math.max(minutos(o.evento.hora) + 20, fimEm(o.evento)), col: 0, cols: 1 }))
    .sort((a, b) => a.ini - b.ini || b.fim - a.fim)
  let grupo: typeof itens = []
  let fimGrupo = -1
  const fechar = () => {
    const n = Math.max(1, ...grupo.map((g) => g.col + 1))
    grupo.forEach((g) => (g.cols = n))
    grupo = []
  }
  for (const it of itens) {
    if (it.ini >= fimGrupo && grupo.length) fechar()
    const ocupadas = new Set(grupo.filter((g) => g.fim > it.ini).map((g) => g.col))
    let c = 0
    while (ocupadas.has(c)) c++
    it.col = c
    grupo.push(it)
    fimGrupo = Math.max(fimGrupo, it.fim)
  }
  if (grupo.length) fechar()
  return itens
}

export function VistaSemana({ cursor, ocorrencias, abrir, criar }: Comum & { cursor: Date }) {
  const tipos = useTiposEvento()
  const inicio = inicioSemana(cursor)
  const dias = Array.from({ length: 7 }, (_, i) => addDias(inicio, i))
  const mapa = useMemo(() => porDia(ocorrencias), [ocorrencias])
  const hj = isoData(hoje())
  const rolagem = useRef<HTMLDivElement>(null)
  const agora = new Date()
  const minAgora = agora.getHours() * 60 + agora.getMinutes()
  const temDiaTodo = dias.some((d) => (mapa.get(isoData(d)) ?? []).some((o) => o.evento.diaTodo))

  useEffect(() => {
    // começa mostrando a partir das 7h
    rolagem.current?.scrollTo({ top: ALTURA_HORA * 7 - 8 })
  }, [])

  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <div className="min-w-[680px]">
          {/* cabeçalho */}
          <div className="grid grid-cols-[52px_repeat(7,1fr)] border-b bg-muted/40">
            <span />
            {dias.map((d) => {
              const iso = isoData(d)
              return (
                <button key={iso} type="button" onClick={() => criar?.(iso)} disabled={!criar} className="flex flex-col items-center gap-0.5 py-2 enabled:hover:bg-muted/70">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{DIAS[d.getDay()]}</span>
                  <span className={cn("grid size-8 place-items-center rounded-full font-display text-lg font-bold tabular", iso === hj && "bg-marca text-white shadow-md shadow-primary/30")}>{d.getDate()}</span>
                </button>
              )
            })}
          </div>
          {temDiaTodo && (
            <div className="grid grid-cols-[52px_repeat(7,1fr)] border-b">
              <span className="py-1 pr-2 text-right text-[10px] text-muted-foreground">dia todo</span>
              {dias.map((d) => (
                <div key={isoData(d)} className="flex flex-col gap-0.5 border-l p-0.5">
                  {(mapa.get(isoData(d)) ?? []).filter((o) => o.evento.diaTodo).map((o) => <Etiqueta key={o.chave} o={o} cor={corDoTipo(tipos, o.evento.tipo)} abrir={abrir} />)}
                </div>
              ))}
            </div>
          )}
          {/* grade de horas */}
          <div ref={rolagem} className="max-h-[62dvh] overflow-y-auto">
            <div className="relative grid grid-cols-[52px_repeat(7,1fr)]" style={{ height: ALTURA_HORA * 24 }}>
              <div className="relative">
                {Array.from({ length: 24 }, (_, h) => (
                  <span key={h} className="absolute right-2 -translate-y-1/2 text-[10px] tabular text-muted-foreground" style={{ top: h * ALTURA_HORA }}>{h > 0 ? `${String(h).padStart(2, "0")}:00` : ""}</span>
                ))}
              </div>
              {dias.map((d) => {
                const iso = isoData(d)
                const itens = arrumar(mapa.get(iso) ?? [])
                return (
                  <div
                    key={iso}
                    className={cn("relative border-l", iso === hj && "bg-primary/[0.03]")}
                    onClick={(ev) => {
                      if (!criar) return
                      const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top
                      const h = Math.min(23, Math.max(0, Math.floor(y / ALTURA_HORA)))
                      criar(iso, `${String(h).padStart(2, "0")}:00`)
                    }}
                  >
                    {Array.from({ length: 24 }, (_, h) => <div key={h} className="absolute inset-x-0 border-t border-border/60" style={{ top: h * ALTURA_HORA }} />)}
                    {iso === hj && (
                      <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: (minAgora / 60) * ALTURA_HORA }}>
                        <span className="-ml-1 size-2.5 rounded-full bg-destructive" />
                        <span className="h-0.5 flex-1 bg-destructive" />
                      </div>
                    )}
                    {itens.map(({ o, ini, fim, col, cols }) => {
                      const cor = corDoTipo(tipos, o.evento.tipo)
                      const altura = Math.max(20, ((fim - ini) / 60) * ALTURA_HORA - 2)
                      return (
                        <motion.button
                          key={o.chave}
                          type="button"
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ zIndex: 30, scale: 1.02 }}
                          onClick={(ev) => { ev.stopPropagation(); abrir(o) }}
                          className="absolute z-10 overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight shadow-sm"
                          style={{
                            top: (ini / 60) * ALTURA_HORA + 1,
                            height: altura,
                            left: `calc(${(col / cols) * 100}% + 2px)`,
                            width: `calc(${100 / cols}% - 4px)`,
                            borderColor: cor,
                            ...estiloSuave(cor),
                            background: `color-mix(in oklab, ${cor} 18%, var(--card))`,
                          }}
                          title={`${o.evento.titulo} · ${textoHorario(o.evento)}`}
                        >
                          <span className="block truncate font-semibold">{o.evento.titulo}</span>
                          {altura > 34 && <span className="block truncate opacity-80">{textoHorario(o.evento)}</span>}
                          {altura > 50 && o.evento.local && <span className="block truncate opacity-70">{o.evento.local}</span>}
                        </motion.button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Lista ---------------- */
export function VistaLista({ ocorrencias, abrir }: Comum) {
  const tipos = useTiposEvento()
  const h = hoje()
  const grupos = useMemo(() => {
    const m = new Map<string, Ocorrencia[]>()
    for (const o of ocorrencias) {
      const d = parseData(o.data)
      const k = `${MESES_LONGOS[d.getMonth()]} de ${d.getFullYear()}`
      m.set(k, [...(m.get(k) ?? []), o])
    }
    return [...m.entries()]
  }, [ocorrencias])

  if (!grupos.length) return <p className="rounded-3xl border-2 border-dashed py-12 text-center text-muted-foreground">Nenhum evento nesse período.</p>

  return (
    <div className="flex flex-col gap-8">
      {grupos.map(([mes, lista]) => (
        <section key={mes}>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{mes}</h2>
          <div className="relative flex flex-col gap-3 before:absolute before:bottom-4 before:left-[27px] before:top-4 before:w-0.5 before:rounded-full before:bg-border">
            {lista.map((o, i) => {
              const d = parseData(o.data)
              const dias = Math.round((d.getTime() - h.getTime()) / 86400000)
              const cor = corDoTipo(tipos, o.evento.tipo)
              return (
                <motion.div key={o.chave} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ ...mola, delay: Math.min(i * 0.04, 0.4) }} className="relative flex gap-4">
                  <div className={cn("z-10 w-14 shrink-0 rounded-2xl border bg-card py-2 text-center shadow-sm", dias === 0 && "border-primary/40 ring-2 ring-primary/20")}>
                    <div className="font-display text-2xl font-extrabold leading-none tabular">{d.getDate()}</div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{DIAS[d.getDay()]} · {MESES[d.getMonth()]}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <CartaoOcorrencia o={o} cor={cor} abrir={abrir} i={0} />
                    {dias >= 0 && dias <= 7 && <span className="ml-1 mt-1 inline-block text-[11px] text-muted-foreground">{dias === 0 ? "hoje" : dias === 1 ? "amanhã" : `em ${dias} dias`}</span>}
                  </div>
                </motion.div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
