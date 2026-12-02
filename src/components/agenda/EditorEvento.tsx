import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { AlignLeft, CalendarClock, Loader2, MapPin, Repeat, Tag, TriangleAlert, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Interruptor } from "@/components/comum"
import { useApp, useAdmin, type DadosEvento, type ModoSerie } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { addDias, hoje, isoData, parseData } from "@/lib/format"
import { conflitos, descreverRepeticao, DIAS_LONGOS, minutos, ocorrenciasEntre, opcoesRepeticao, ROTULO_REPETICAO, textoHorario, type Ocorrencia } from "@/lib/agenda"
import type { Repeticao } from "@/lib/types"
import { cn } from "@/lib/utils"
import { corDoTipo, useTiposEvento } from "./comum"
import { EscolherModo } from "./EscolherModo"

export type AbrirEditor = { novo: true; data?: string; hora?: string } | { novo?: false; ocorrencia: Ocorrencia }

const LETRAS = ["D", "S", "T", "Q", "Q", "S", "S"]

const somarMin = (h: string, m: number) => {
  const t = Math.max(0, Math.min(23 * 60 + 59, minutos(h) + m))
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`
}

type Rapida = ReturnType<typeof opcoesRepeticao>[number]["id"]

function rapidaDe(f: DadosEvento): Rapida {
  if (f.repetir === "nao") return "nao"
  if (f.intervalo !== 1) return "personalizado"
  const dow = parseData(f.data).getDay()
  if (f.repetir === "diario") return "diario"
  if (f.repetir === "anual") return "anual"
  if (f.repetir === "mensal") return f.mensalPor === "semana" ? "mensal-semana" : "mensal-dia"
  const dias = [...(f.diasSemana?.length ? f.diasSemana : [dow])].sort().join()
  if (dias === String(dow)) return "semanal"
  if (dias === "1,2,3,4,5") return "uteis"
  return "personalizado"
}

const regraDe = (f: Pick<DadosEvento, "repetir" | "intervalo" | "diasSemana" | "mensalPor" | "repetirAte" | "repetirVezes">) =>
  JSON.stringify([f.repetir, f.intervalo, [...(f.diasSemana ?? [])].sort(), f.mensalPor, f.repetirAte, f.repetirVezes])

export function EditorEvento({ abrir, fechar }: { abrir: AbrirEditor | null; fechar: () => void }) {
  const { eventos, locais, salvarEvento } = useApp()
  const admin = useAdmin()
  const tipos = useTiposEvento()
  const ativos = useMemo(() => locais.filter((l) => l.ativo).sort((a, b) => a.ordem - b.ordem), [locais])
  const [f, setF] = useState<DadosEvento | null>(null)
  const [personalizar, setPersonalizar] = useState(false)
  const [outroLocal, setOutroLocal] = useState(false)
  const [comFim, setComFim] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [perguntar, setPerguntar] = useState(false)

  const ocorrencia = abrir && !abrir.novo ? abrir.ocorrencia : null
  const serie = ocorrencia?.serieId ? eventos.find((e) => e.id === ocorrencia.serieId) ?? null : null

  useEffect(() => {
    if (!abrir) return
    setPerguntar(false)
    if (abrir.novo) {
      const hora = abrir.hora ?? "19:00"
      const l = ativos[0]
      setF({
        titulo: "", data: abrir.data ?? isoData(hoje()), hora, horaFim: somarMin(hora, abrir.hora ? 60 : 120), diaTodo: false,
        local: l?.nome ?? "", localId: l?.id ?? null, tipo: tipos[0], descricao: "", vagas: 0,
        repetir: "nao", intervalo: 1, diasSemana: null, mensalPor: "dia", repetirAte: null, repetirVezes: null,
      })
      setOutroLocal(!l)
      setComFim(true)
      setPersonalizar(false)
      return
    }
    const o = abrir.ocorrencia
    const e = o.evento
    const regra = serie ?? e
    const dados: DadosEvento = {
      titulo: e.titulo, data: o.data, hora: e.hora, horaFim: e.horaFim, diaTodo: e.diaTodo, local: e.local, localId: e.localId,
      tipo: e.tipo, descricao: e.descricao, vagas: e.vagas,
      repetir: regra.repetir, intervalo: regra.intervalo, diasSemana: regra.diasSemana, mensalPor: regra.mensalPor,
      repetirAte: regra.repetirAte, repetirVezes: regra.repetirVezes,
    }
    setF(dados)
    setOutroLocal(!e.localId && !!e.local)
    setComFim(!!e.horaFim)
    setPersonalizar(rapidaDe(dados) === "personalizado")
  }, [abrir]) // eslint-disable-line react-hooks/exhaustive-deps

  const choques = useMemo(() => {
    if (!f) return []
    const d = parseData(f.data)
    const ignorar = (o: Ocorrencia) => !!ocorrencia && (o.evento.id === ocorrencia.evento.id || (!!serie && o.serieId === serie.id))
    return conflitos(ocorrenciasEntre(eventos, d, d), { ...f, horaFim: comFim ? f.horaFim : null }, ignorar)
  }, [f, eventos, ocorrencia, serie, comFim])

  if (!abrir) return null
  const muda = (p: Partial<DadosEvento>) => setF((x) => (x ? { ...x, ...p } : x))
  const rapida = f ? (personalizar ? "personalizado" : rapidaDe(f)) : "nao"
  const dow = f ? parseData(f.data).getDay() : 0
  const termino = !f ? "nunca" : f.repetirAte ? "data" : f.repetirVezes ? "vezes" : "nunca"
  const regraMudou = !!serie && !!f && regraDe(f) !== regraDe(serie)

  const escolherRapida = (id: Rapida) => {
    if (!f) return
    setPersonalizar(id === "personalizado")
    const base = { intervalo: 1, diasSemana: null as number[] | null }
    if (id === "nao") muda({ repetir: "nao" })
    if (id === "diario") muda({ ...base, repetir: "diario" })
    if (id === "semanal") muda({ ...base, repetir: "semanal", diasSemana: [dow] })
    if (id === "uteis") muda({ ...base, repetir: "semanal", diasSemana: [1, 2, 3, 4, 5] })
    if (id === "mensal-semana") muda({ ...base, repetir: "mensal", mensalPor: "semana" })
    if (id === "mensal-dia") muda({ ...base, repetir: "mensal", mensalPor: "dia" })
    if (id === "anual") muda({ ...base, repetir: "anual" })
    if (id === "personalizado" && f.repetir === "nao") muda({ repetir: "semanal", diasSemana: [dow] })
  }

  const mudarData = (data: string) => {
    if (!f || !data) return
    const p: Partial<DadosEvento> = { data }
    // repetição semanal de um dia só acompanha o novo dia da semana
    if (f.repetir === "semanal" && (f.diasSemana?.length ?? 1) <= 1) p.diasSemana = [parseData(data).getDay()]
    if (f.repetirAte && f.repetirAte < data) p.repetirAte = isoData(addDias(parseData(data), 90))
    muda(p)
  }
  const mudarHora = (hora: string) => {
    if (!f || !hora) return
    // mantém a duração, como no Google Agenda
    const dur = f.horaFim ? minutos(f.horaFim) - minutos(f.hora) : 60
    muda({ hora, horaFim: somarMin(hora, Math.max(15, dur)) })
  }

  const salvar = async (modo?: ModoSerie) => {
    if (!f) return
    const dados: DadosEvento = { ...f, horaFim: comFim && !f.diaTodo ? f.horaFim : null }
    setSalvando(true)
    try {
      await salvarEvento(dados, ocorrencia ? { ocorrencia, modo: modo ?? "todos" } : undefined)
      toast.success(ocorrencia ? "Evento atualizado" : f.repetir !== "nao" ? "Eventos criados" : "Evento criado", { description: f.repetir !== "nao" ? descreverRepeticao(dados) : undefined })
      fechar()
    } catch (err) {
      toast.error(mensagemErro(err))
    } finally {
      setSalvando(false)
      setPerguntar(false)
    }
  }

  const enviar = (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!f) return
    if (!f.titulo.trim()) return void toast.error("Dê um nome ao evento.")
    if (comFim && !f.diaTodo && f.horaFim && f.horaFim <= f.hora) return void toast.error("O término precisa ser depois do início.")
    if (f.repetir === "semanal" && !f.diasSemana?.length) return void toast.error("Escolha pelo menos um dia da semana.")
    if (f.repetirAte && f.repetirAte < f.data) return void toast.error("A repetição precisa terminar depois do primeiro dia.")
    if (outroLocal && !f.local.trim()) return void toast.error("Escreva onde vai ser, ou escolha um local da lista.")
    if (serie) setPerguntar(true)
    else void salvar()
  }

  const cor = f ? corDoTipo(tipos, f.tipo) : "#6366f1"

  return (
    <>
      <Dialog open={!!abrir && !perguntar} onOpenChange={(v) => !v && !perguntar && fechar()}>
        <DialogContent className="max-h-[94dvh] overflow-y-auto rounded-3xl p-0 sm:max-w-xl">
          <motion.div aria-hidden className="h-1.5 w-full" animate={{ backgroundColor: cor }} />
          {f && (
            <form className="grid gap-5 px-6 pb-6 pt-3" onSubmit={enviar}>
              <DialogHeader className="sr-only">
                <DialogTitle>{ocorrencia ? "Editar evento" : "Novo evento"}</DialogTitle>
                <DialogDescription>Ele aparece na agenda e na área dos pais.</DialogDescription>
              </DialogHeader>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{ocorrencia ? "Editar evento" : "Novo evento"}</div>
              <Input
                autoFocus={!ocorrencia}
                value={f.titulo}
                onChange={(e) => muda({ titulo: e.target.value })}
                placeholder="Adicionar título"
                maxLength={120}
                aria-label="Título"
                className="-mt-3 h-auto border-0 border-b-2 rounded-none bg-transparent px-0 pb-2 font-display text-2xl font-bold shadow-none focus-visible:border-primary focus-visible:ring-0 dark:bg-transparent"
              />

              {/* Tipo */}
              <Linha icone={<Tag />}>
                <div className="flex flex-wrap gap-1.5">
                  {tipos.map((t) => {
                    const c = corDoTipo(tipos, t)
                    const ativo = f.tipo === t
                    return (
                      <button key={t} type="button" onClick={() => muda({ tipo: t })} className={cn("relative rounded-full px-3 py-1 text-sm font-semibold transition-colors", ativo ? "text-white" : "bg-muted text-muted-foreground hover:text-foreground")}>
                        {ativo && <motion.span layoutId="tipo-evento" className="absolute inset-0 rounded-full" style={{ background: c }} />}
                        <span className="relative flex items-center gap-1.5">{!ativo && <span className="size-2 rounded-full" style={{ background: c }} />}{t}</span>
                      </button>
                    )
                  })}
                </div>
              </Linha>

              {/* Quando */}
              <Linha icone={<CalendarClock />}>
                <div className="grid gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input type="date" value={f.data} onChange={(e) => mudarData(e.target.value)} required aria-label="Dia" className="h-10 w-auto rounded-xl" />
                    {!f.diaTodo && (
                      <>
                        <Input type="time" value={f.hora} onChange={(e) => mudarHora(e.target.value)} required aria-label="Início" className="h-10 w-[7.5rem] rounded-xl" />
                        {comFim ? (
                          <>
                            <span className="text-muted-foreground">até</span>
                            <Input type="time" value={f.horaFim ?? ""} onChange={(e) => muda({ horaFim: e.target.value })} aria-label="Término" className="h-10 w-[7.5rem] rounded-xl" />
                          </>
                        ) : (
                          <Button type="button" variant="ghost" size="sm" className="rounded-lg text-muted-foreground" onClick={() => { setComFim(true); muda({ horaFim: somarMin(f.hora, 60) }) }}>+ término</Button>
                        )}
                      </>
                    )}
                  </div>
                  <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm">
                    <Interruptor ligado={f.diaTodo} rotulo="Dia inteiro" aoMudar={(v) => muda({ diaTodo: v })} pequeno />
                    Dia inteiro
                  </label>
                </div>
              </Linha>

              {/* Repetição */}
              <Linha icone={<Repeat />}>
                <div className="grid gap-3">
                  <Select value={rapida} onValueChange={(v) => escolherRapida(v as Rapida)}>
                    <SelectTrigger className="h-10 w-full rounded-xl sm:w-80"><SelectValue /></SelectTrigger>
                    <SelectContent>{opcoesRepeticao(f.data).map((o) => <SelectItem key={o.id} value={o.id}>{o.rotulo}</SelectItem>)}</SelectContent>
                  </Select>
                  <AnimatePresence initial={false}>
                    {rapida === "personalizado" && f.repetir !== "nao" && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="grid gap-3 rounded-2xl bg-muted/60 p-3">
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            Repetir a cada
                            <Input type="number" min={1} max={99} value={f.intervalo} onChange={(e) => muda({ intervalo: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })} className="h-9 w-16 rounded-lg bg-background" aria-label="Intervalo" />
                            <Select value={f.repetir} onValueChange={(v) => muda({ repetir: v as Repeticao, diasSemana: v === "semanal" ? f.diasSemana ?? [dow] : f.diasSemana })}>
                              <SelectTrigger className="h-9 w-32 rounded-lg bg-background"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {(["diario", "semanal", "mensal", "anual"] as const).map((r) => <SelectItem key={r} value={r}>{ROTULO_REPETICAO[r][f.intervalo === 1 ? 0 : 1]}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>
                          {f.repetir === "semanal" && (
                            <div className="flex gap-1.5" role="group" aria-label="Dias da semana">
                              {LETRAS.map((l, i) => {
                                const on = (f.diasSemana ?? [dow]).includes(i)
                                return (
                                  <motion.button
                                    key={i}
                                    type="button"
                                    whileTap={{ scale: 0.88 }}
                                    aria-pressed={on}
                                    aria-label={DIAS_LONGOS[i]}
                                    onClick={() => {
                                      const atual = f.diasSemana ?? [dow]
                                      muda({ diasSemana: on ? atual.filter((x) => x !== i) : [...atual, i].sort() })
                                    }}
                                    className={cn("grid size-9 place-items-center rounded-full text-xs font-bold transition-colors", on ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground ring-1 ring-border")}
                                  >
                                    {l}
                                  </motion.button>
                                )
                              })}
                            </div>
                          )}
                          {f.repetir === "mensal" && (
                            <Select value={f.mensalPor} onValueChange={(v) => muda({ mensalPor: v as "dia" | "semana" })}>
                              <SelectTrigger className="h-9 w-full rounded-lg bg-background sm:w-72"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="dia">{opcoesRepeticao(f.data)[5].rotulo.replace("Todo mês, ", "")}</SelectItem>
                                <SelectItem value="semana">{opcoesRepeticao(f.data)[4].rotulo.replace("Todo mês, ", "")}</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {f.repetir !== "nao" && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Termina</span>
                      <Select
                        value={termino}
                        onValueChange={(v) => {
                          if (v === "nunca") muda({ repetirAte: null, repetirVezes: null })
                          if (v === "data") muda({ repetirAte: isoData(addDias(parseData(f.data), 90)), repetirVezes: null })
                          if (v === "vezes") muda({ repetirAte: null, repetirVezes: 10 })
                        }}
                      >
                        <SelectTrigger className="h-9 w-36 rounded-lg"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="nunca">Nunca</SelectItem>
                          <SelectItem value="data">Em uma data</SelectItem>
                          <SelectItem value="vezes">Depois de</SelectItem>
                        </SelectContent>
                      </Select>
                      {termino === "data" && <Input type="date" min={f.data} value={f.repetirAte ?? ""} onChange={(e) => muda({ repetirAte: e.target.value || null })} aria-label="Termina em" className="h-9 w-auto rounded-lg" />}
                      {termino === "vezes" && (
                        <span className="flex items-center gap-2">
                          <Input type="number" min={1} max={1000} value={f.repetirVezes ?? 1} onChange={(e) => muda({ repetirVezes: Math.max(1, Math.min(1000, Number(e.target.value) || 1)) })} aria-label="Quantas vezes" className="h-9 w-20 rounded-lg" />
                          vezes
                        </span>
                      )}
                    </div>
                  )}
                  {f.repetir !== "nao" && <p className="text-xs text-muted-foreground">{descreverRepeticao(f)}</p>}
                </div>
              </Linha>

              {/* Local */}
              <Linha icone={<MapPin />}>
                <div className="grid gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {ativos.map((l) => {
                      const on = !outroLocal && f.localId === l.id
                      return (
                        <button key={l.id} type="button" onClick={() => { setOutroLocal(false); muda({ localId: l.id, local: l.nome }) }} className={cn("flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors", on ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
                          <span className="size-2 rounded-full" style={{ background: l.cor }} />{l.nome}
                        </button>
                      )
                    })}
                    <button type="button" onClick={() => { setOutroLocal(true); muda({ localId: null, local: f.localId ? "" : f.local }) }} className={cn("rounded-xl px-3 py-1.5 text-sm font-medium transition-colors", outroLocal ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
                      Outro lugar
                    </button>
                  </div>
                  {outroLocal && <Input value={f.local} onChange={(e) => muda({ local: e.target.value })} placeholder="Ex.: Chácara do retiro, Rua…" maxLength={120} className="h-10 rounded-xl" autoFocus />}
                  {admin && <Link to="/configuracoes?aba=locais" onClick={fechar} className="w-fit text-xs font-medium text-primary hover:underline">Cadastrar ou organizar os locais</Link>}
                  <AnimatePresence>
                    {choques.length > 0 && (
                      <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
                        <div>
                          <b>Mesmo local e horário:</b> {choques.slice(0, 3).map((c) => `${c.evento.titulo} (${textoHorario(c.evento)})`).join(", ")}{choques.length > 3 ? "…" : ""}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Linha>

              <Linha icone={<Users />}>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Input type="number" min={0} max={100000} value={f.vagas} onChange={(e) => muda({ vagas: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} aria-label="Vagas" className="h-10 w-24 rounded-xl" />
                  <span className="text-muted-foreground">{f.vagas > 0 ? (f.repetir !== "nao" ? "vagas em cada dia, com inscrição" : "vagas, com inscrição") : "vagas (0 = aberto a todos, sem inscrição)"}</span>
                </div>
              </Linha>

              <Linha icone={<AlignLeft />}>
                <Label htmlFor="evento-descricao" className="sr-only">Descrição</Label>
                <Textarea id="evento-descricao" value={f.descricao} onChange={(e) => muda({ descricao: e.target.value })} rows={3} maxLength={2000} placeholder="Descrição, o que levar, quem participa…" className="rounded-xl" />
              </Linha>

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" className="rounded-xl" onClick={fechar}>Cancelar</Button>
                <Button type="submit" disabled={salvando} className="rounded-xl px-6">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <EscolherModo
        aberto={perguntar}
        titulo="Salvar evento recorrente"
        modos={regraMudou ? ["seguintes", "todos"] : ["este", "seguintes", "todos"]}
        ocupado={salvando}
        aoEscolher={(m) => void salvar(m)}
        aoCancelar={() => setPerguntar(false)}
      />
    </>
  )
}

function Linha({ icone, children }: { icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[28px_1fr] items-start gap-3">
      <span className="mt-2 text-muted-foreground [&_svg]:size-[18px]">{icone}</span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
