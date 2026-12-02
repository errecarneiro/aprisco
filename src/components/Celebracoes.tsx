import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { CalendarClock, ChevronDown, History, Loader2, Lock, PartyPopper, Plus, Users } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useApp, useJanelas, useSalasAtivas } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { faixaTexto, fmtDiaIso, fmtHora, hoje, isoData } from "@/lib/format"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { Celebracao, Checkin } from "@/lib/types"
import { AlertaAlergia, AvatarCrianca, NumeroAnimado } from "@/components/comum"
import { DetalhePresenca } from "@/components/janelas/Janelas"

const conteudo = "max-h-[92dvh] overflow-y-auto sm:max-w-lg rounded-3xl"

/** Painel do topo da tela de check-in: celebrações abertas agora */
export function PainelCelebracoes() {
  const { celebracoes, checkins, fecharCelebracoes, salas } = useApp()
  const [abrir, setAbrir] = useState(false)
  const [historico, setHistorico] = useState(false)
  const [vendo, setVendo] = useState<Celebracao | null>(null)
  const [confirmar, setConfirmar] = useState<string[] | null>(null)
  const [fechando, setFechando] = useState(false)

  const abertas = useMemo(
    () => {
      const ordem = (id: string | null) => salas.find((s) => s.id === id)?.ordem ?? 99
      return celebracoes.filter((c) => !c.fechadaEm).sort((a, b) => ordem(a.salaId) - ordem(b.salaId) || a.inicio.localeCompare(b.inicio))
    },
    [celebracoes, salas],
  )
  const naSala = (id: string) => checkins.filter((k) => k.celebracaoId === id && !k.saida).length
  const presentes = (id: string) => checkins.filter((k) => k.celebracaoId === id).length
  const aindaDentro = confirmar ? confirmar.reduce((n, id) => n + naSala(id), 0) : 0

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Celebrações abertas</h2>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => setHistorico(true)}><History /> Anteriores</Button>
          {abertas.length > 1 && <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setConfirmar(abertas.map((c) => c.id))}><Lock /> Fechar todas</Button>}
          <Button size="sm" className="rounded-xl" onClick={() => setAbrir(true)}><Plus /> Abrir celebração</Button>
        </div>
      </div>

      {abertas.length === 0 ? (
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2 }}
          onClick={() => setAbrir(true)}
          className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-primary/30 bg-primary/5 p-4 text-left"
        >
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25"><PartyPopper className="size-6" /></div>
          <div>
            <div className="font-semibold">Nenhuma celebração aberta</div>
            <div className="text-sm text-muted-foreground">Abra o culto de hoje para todas as salas de uma vez. As crianças entram na lista certa sozinhas.</div>
          </div>
        </motion.button>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AnimatePresence initial={true} mode="popLayout">
            {abertas.map((c, i) => (
              <motion.div
                layout
                key={c.id}
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0, transition: { ...mola, delay: i * 0.05 } }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative flex flex-col gap-3 overflow-clip rounded-3xl border bg-card p-4 shadow-sm"
              >
                <span className="absolute right-4 top-4 flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" /><span className="relative size-2.5 rounded-full bg-success" /></span>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-primary">{c.sala}</div>
                  <div className="truncate pr-5 font-display font-bold">{c.titulo}</div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground"><CalendarClock className="size-3.5" /> {fmtHora(c.inicio)} às {fmtHora(c.fim)}</div>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="font-display text-3xl font-extrabold leading-none"><NumeroAnimado valor={naSala(c.id)} /></div>
                    <div className="text-xs text-muted-foreground">na sala · {presentes(c.id)} vieram</div>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-8 rounded-xl" onClick={() => setVendo(c)}><Users /> Ver</Button>
                    <Button size="sm" variant="outline" className="h-8 rounded-xl" onClick={() => setConfirmar([c.id])}>Fechar</Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <JanelaAbrirCelebracao aberta={abrir} setAberta={setAbrir} />
      <JanelaHistorico aberta={historico} setAberta={setHistorico} aoEscolher={(c) => { setHistorico(false); setVendo(c) }} />
      <JanelaCelebracao celebracao={vendo} fechar={() => setVendo(null)} />

      <Dialog open={!!confirmar} onOpenChange={(v) => !v && setConfirmar(null)}>
        <DialogContent className="rounded-3xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{confirmar && confirmar.length > 1 ? "Fechar todas as celebrações?" : "Fechar a celebração?"}</DialogTitle>
            <DialogDescription>
              {aindaDentro > 0
                ? `Ainda há ${aindaDentro} ${aindaDentro === 1 ? "criança" : "crianças"} na sala. Elas continuam aparecendo para a saída normalmente.`
                : "Novos check-ins não vão mais entrar nesta lista."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setConfirmar(null)}>Cancelar</Button>
            <Button
              className="rounded-xl"
              disabled={fechando}
              onClick={async () => {
                if (!confirmar) return
                setFechando(true)
                try {
                  await fecharCelebracoes(confirmar)
                  toast.success(confirmar.length > 1 ? "Celebrações fechadas" : "Celebração fechada")
                  setConfirmar(null)
                } catch (e) {
                  toast.error(mensagemErro(e))
                } finally {
                  setFechando(false)
                }
              }}
            >
              {fechando && <Loader2 className="animate-spin" />} Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function JanelaAbrirCelebracao({ aberta, setAberta }: { aberta: boolean; setAberta: (v: boolean) => void }) {
  const abrirCelebracoes = useApp((s) => s.abrirCelebracoes)
  const celebracoes = useApp((s) => s.celebracoes)
  const SALAS = useSalasAtivas()
  const abertas = useMemo(() => celebracoes.filter((c) => !c.fechadaEm).map((c) => c.salaId), [celebracoes])
  const [salas, setSalas] = useState<string[]>([])
  const [salvando, setSalvando] = useState(false)
  const agora = new Date()
  const horaPadrao = `${String(agora.getHours()).padStart(2, "0")}:${agora.getMinutes() < 30 ? "00" : "30"}`
  const fimPadrao = `${String(Math.min(agora.getHours() + 2, 23)).padStart(2, "0")}:${agora.getMinutes() < 30 ? "00" : "30"}`

  useEffect(() => { if (aberta) setSalas(SALAS.filter((s) => !abertas.includes(s.id)).map((s) => s.id)) }, [aberta]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={aberta} onOpenChange={setAberta}>
      <DialogContent className={conteudo}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Abrir celebração</DialogTitle>
          <DialogDescription>Escolha as salas. Cada sala ganha a sua lista de crianças.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            const g = (k: string) => String(f.get(k) ?? "").trim()
            const inicio = new Date(`${g("cel-data")}T${g("cel-inicio")}`)
            const fim = new Date(`${g("cel-data")}T${g("cel-fim")}`)
            if (fim <= inicio) fim.setDate(fim.getDate() + 1)
            setSalvando(true)
            try {
              await abrirCelebracoes({ titulo: g("cel-titulo"), inicio: inicio.toISOString(), fim: fim.toISOString(), salas })
              toast.success(salas.length > 1 ? `${salas.length} salas abertas. Bom culto!` : `${SALAS.find((x) => x.id === salas[0])?.nome} aberta. Bom culto!`)
              setAberta(false)
            } catch (err) {
              toast.error(mensagemErro(err))
            } finally {
              setSalvando(false)
            }
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="cel-titulo">Nome</Label>
            <Input id="cel-titulo" name="cel-titulo" required defaultValue={agora.getDay() === 0 ? (agora.getHours() < 14 ? "Culto da manhã" : "Culto da noite") : "Culto"} className="h-10 rounded-xl" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="cel-data">Dia</Label>
              <Input id="cel-data" name="cel-data" type="date" required defaultValue={isoData(hoje())} className="h-10 rounded-xl" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cel-inicio">Começa</Label>
              <Input id="cel-inicio" name="cel-inicio" type="time" required defaultValue={horaPadrao} className="h-10 rounded-xl" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cel-fim">Termina</Label>
              <Input id="cel-fim" name="cel-fim" type="time" required defaultValue={fimPadrao} className="h-10 rounded-xl" />
            </div>
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Salas</Label>
              <button type="button" className="text-sm font-medium text-primary" onClick={() => setSalas(salas.length === SALAS.length ? [] : SALAS.map((x) => x.id))}>
                {salas.length === SALAS.length ? "Limpar" : "Todas"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SALAS.map((sala) => {
                const s = sala.id
                const marcada = salas.includes(s)
                const jaAberta = abertas.includes(s)
                return (
                  <motion.button
                    key={s}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSalas(marcada ? salas.filter((x) => x !== s) : [...salas, s])}
                    className={cn("relative overflow-clip rounded-2xl border p-3 text-left transition-colors", marcada ? "border-primary text-primary-foreground" : "bg-card hover:border-primary/40")}
                  >
                    <AnimatePresence>{marcada && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-primary" />}</AnimatePresence>
                    <span className="relative flex items-center gap-1.5 text-sm font-semibold"><span className="size-2 shrink-0 rounded-full" style={{ background: sala.cor }} />{sala.nome}</span>
                    <span className={cn("relative block text-xs", marcada ? "opacity-80" : "text-muted-foreground")}>{jaAberta ? "já tem uma aberta" : faixaTexto(sala)}</span>
                  </motion.button>
                )
              })}
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAberta(false)}>Cancelar</Button>
            <Button type="submit" disabled={salvando || salas.length === 0} className="rounded-xl">
              {salvando && <Loader2 className="animate-spin" />} Abrir {salas.length > 1 ? `${salas.length} salas` : "sala"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function JanelaHistorico({ aberta, setAberta, aoEscolher }: { aberta: boolean; setAberta: (v: boolean) => void; aoEscolher: (c: Celebracao) => void }) {
  const celebracoes = useApp((s) => s.celebracoes)
  const grupos = useMemo(() => {
    const m = new Map<string, Celebracao[]>()
    for (const c of celebracoes.filter((x) => x.fechadaEm)) {
      const dia = fmtDiaIso(c.inicio)
      m.set(dia, [...(m.get(dia) ?? []), c])
    }
    return [...m.entries()]
  }, [celebracoes])
  return (
    <Dialog open={aberta} onOpenChange={setAberta}>
      <DialogContent className={conteudo}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Celebrações anteriores</DialogTitle>
          <DialogDescription>Últimos 45 dias. Toque para ver quem veio.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {grupos.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma celebração fechada ainda.</p>}
          {grupos.map(([dia, lista], gi) => (
            <motion.div key={dia} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: gi * 0.04 } }}>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{dia}</div>
              <div className="flex flex-col divide-y rounded-2xl border">
                {lista.map((c) => (
                  <button key={c.id} onClick={() => aoEscolher(c)} className="flex items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/60">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{c.titulo}</div>
                      <div className="text-sm text-muted-foreground">{c.sala} · {fmtHora(c.inicio)} às {fmtHora(c.fim)}</div>
                    </div>
                    <ChevronDown className="size-4 -rotate-90 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

type Filtro = "todas" | "dentro" | "sairam"

function JanelaCelebracao({ celebracao, fechar }: { celebracao: Celebracao | null; fechar: () => void }) {
  const { criancas, checkins, checkinsDaCelebracao } = useApp()
  const abrirFicha = useJanelas((s) => s.abrirFicha)
  const [lista, setLista] = useState<Checkin[] | null>(null)
  const [filtro, setFiltro] = useState<Filtro>("todas")
  const [aberto, setAberto] = useState<string | null>(null)

  // recarrega quando os check-ins ao vivo mudam
  const sinal = checkins.filter((k) => k.celebracaoId === celebracao?.id).map((k) => k.id + (k.saida ?? "")).join()
  useEffect(() => {
    if (!celebracao) { setLista(null); setFiltro("todas"); setAberto(null); return }
    checkinsDaCelebracao(celebracao.id).then(setLista, (e) => toast.error(mensagemErro(e)))
  }, [celebracao, sinal, checkinsDaCelebracao])

  const visiveis = (lista ?? []).filter((k) => filtro === "todas" || (filtro === "dentro" ? !k.saida : !!k.saida))
  const cont = { todas: lista?.length ?? 0, dentro: lista?.filter((k) => !k.saida).length ?? 0, sairam: lista?.filter((k) => k.saida).length ?? 0 }

  return (
    <Dialog open={!!celebracao} onOpenChange={(v) => !v && fechar()}>
      <DialogContent className={conteudo}>
        {celebracao && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl">{celebracao.titulo} · {celebracao.sala}</DialogTitle>
              <DialogDescription>
                {fmtDiaIso(celebracao.inicio)} · {fmtHora(celebracao.inicio)} às {fmtHora(celebracao.fim)}
                {celebracao.fechadaEm ? " · fechada" : " · aberta agora"}
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
              {([["todas", "Todas"], ["dentro", "Na sala"], ["sairam", "Saíram"]] as const).map(([f, r]) => (
                <button key={f} onClick={() => setFiltro(f)} className={cn("relative h-9 rounded-xl text-sm font-medium transition-colors", filtro === f ? "text-foreground" : "text-muted-foreground")}>
                  {filtro === f && <motion.span layoutId="filtro-celebracao" transition={mola} className="absolute inset-0 rounded-xl bg-background shadow-sm" />}
                  <span className="relative">{r} <span className="tabular text-muted-foreground">{cont[f]}</span></span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              {!lista && <Loader2 className="mx-auto my-6 size-6 animate-spin text-muted-foreground" />}
              {lista && visiveis.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Ninguém aqui.</p>}
              <AnimatePresence initial={false}>
                {visiveis.map((k, i) => {
                  const c = criancas.find((x) => x.id === k.criancaId)
                  if (!c) return null
                  const exp = aberto === k.id
                  return (
                    <motion.div layout key={k.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.025, 0.25) } }} exit={{ opacity: 0 }} className="rounded-2xl">
                      <button onClick={() => setAberto(exp ? null : k.id)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-muted/60">
                        <AvatarCrianca crianca={c} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold">{c.nome}</div>
                          <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                            <span>{fmtHora(k.entrada)}{k.saida ? ` → ${fmtHora(k.saida)}` : ""}</span>
                            <AlertaAlergia crianca={c} compacto />
                          </div>
                        </div>
                        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", k.saida ? (k.saidaManual ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground") : "bg-success/15 text-success")}>
                          {k.saida ? (k.saidaManual ? "Saída manual" : "Saiu") : "Na sala"}
                        </span>
                        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", exp && "rotate-180")} />
                      </button>
                      <AnimatePresence initial={false}>
                        {exp && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                            <div className="flex flex-col gap-2 px-2 pb-2">
                              <DetalhePresenca checkin={k} />
                              <Button size="sm" variant="outline" className="self-start rounded-xl" onClick={() => { fechar(); abrirFicha(c.id) }}>Abrir ficha e registros</Button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
