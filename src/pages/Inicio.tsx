import { useMemo, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { motion } from "motion/react"
import { ArrowRight, Baby, Cake, CalendarDays, Heart, LogOut, QrCode, Star, TriangleAlert, Users, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAdmin, useApp, useJanelas, useSalasAtivas } from "@/lib/store"
import { addDias, brl, DIAS, hoje, idade, isoData, MESES, MESES_LONGOS, parseData, primeiroNome, saudacao } from "@/lib/format"
import { faixaTexto } from "@/lib/format"
import { ocorrenciasEntre, textoHorario } from "@/lib/agenda"
import { mola } from "@/lib/motion"
import { AvatarCrianca, Cascata, ItemCascata, NumeroAnimado } from "@/components/comum"
import { cn } from "@/lib/utils"

export default function Inicio() {
  const { criancas, checkins, eventos, lancamentos } = useApp()
  const { abrirCheckin, abrirSaida, abrirFicha } = useJanelas()
  const salas = useSalasAtivas()
  const admin = useAdmin()
  const nome = useApp((s) => s.perfil?.nome)
  const h = hoje()

  // Só considera check-ins cuja criança já foi carregada (os dados chegam em paralelo)
  const ids = new Set(criancas.map((c) => c.id))
  const ativos = checkins.filter((k) => !k.saida && ids.has(k.criancaId))
  const presentes = ativos.map((k) => criancas.find((c) => c.id === k.criancaId)!)
  const comAlergia = presentes.filter((c) => c.alergias)
  // séries que se repetem viram um item por dia
  const proximos = useMemo(() => ocorrenciasEntre(eventos, h, addDias(h, 60)).map((o) => ({ ...o.evento, data: o.data, id: o.chave })), [eventos, h])
  const inicio30 = isoData(addDias(h, -30))
  const { entradas, saidas } = useMemo(() => {
    const recentes = lancamentos.filter((l) => l.data > inicio30)
    return {
      entradas: recentes.filter((l) => l.tipo === "entrada").reduce((s, l) => s + l.valor, 0),
      saidas: recentes.filter((l) => l.tipo === "saida").reduce((s, l) => s + l.valor, 0),
    }
  }, [lancamentos, inicio30])
  const aniversariantes = criancas.filter((c) => parseData(c.nascimento).getMonth() === h.getMonth())

  return (
    <Cascata className="flex flex-col gap-6">
      {/* Boas-vindas */}
      <ItemCascata>
        <section className="relative overflow-clip rounded-[32px] bg-marca px-6 py-7 text-white shadow-xl shadow-primary/30 md:px-9 md:py-9">
          <div aria-hidden className="pontilhado absolute inset-0 opacity-40" />
          <div aria-hidden className="pointer-events-none absolute right-6 top-6 hidden gap-3 md:flex">
            {[<Baby key="b" className="size-5" />, <Heart key="h" className="size-5" />, <Star key="s" className="size-5" />].map((icone, i) => (
              <span key={i} className="animate-flutuar grid size-11 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/20 backdrop-blur" style={{ animationDelay: `${i * 1.2}s` }}>{icone}</span>
            ))}
          </div>
          <motion.div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-sun/30 blur-3xl" animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
          <motion.div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-white/10 blur-3xl" animate={{ x: [0, 30, 0] }} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium opacity-80">{DIAS[h.getDay()]}, {h.getDate()} de {MESES_LONGOS[h.getMonth()].toLowerCase()}</p>
              <h1 className="mt-1 text-3xl font-extrabold md:text-4xl">{saudacao()}, {nome ? primeiroNome(nome) : "equipe"}!</h1>
              <p className="mt-2 max-w-md text-[15px] opacity-85">
                {ativos.length > 0 ? (
                  <>Hoje temos <b className="font-semibold"><NumeroAnimado valor={ativos.length} /> crianças</b> sendo cuidadas nas salas. Que culto abençoado!</>
                ) : (
                  <>Nenhuma criança nas salas agora. Quando as famílias chegarem, é só fazer o check-in.</>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <motion.div whileTap={{ scale: 0.96 }} transition={mola}>
                <Button size="lg" onClick={() => abrirCheckin(true)} className="h-12 rounded-2xl bg-sun px-5 text-sun-foreground shadow-lg shadow-black/10 hover:bg-sun/90 dark:text-sun-foreground">
                  <QrCode /> Fazer check-in
                </Button>
              </motion.div>
              <motion.div whileTap={{ scale: 0.96 }} transition={mola}>
                <Button size="lg" variant="ghost" onClick={() => abrirSaida(true)} className="h-12 rounded-2xl bg-white/14 px-5 text-white ring-1 ring-white/20 backdrop-blur hover:bg-white/22 hover:text-white">
                  <LogOut /> Saída
                </Button>
              </motion.div>
            </div>
          </div>
        </section>
      </ItemCascata>

      {/* Números */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Numero icone={<Baby />} rotulo="Nas salas agora" tom="success">
          <NumeroAnimado valor={ativos.length} />
          <span className="text-base font-semibold text-muted-foreground">/{criancas.length}</span>
        </Numero>
        <Numero icone={<TriangleAlert />} rotulo="Com alergia presentes" tom={comAlergia.length ? "destructive" : "muted"}>
          <NumeroAnimado valor={comAlergia.length} />
        </Numero>
        {admin ? (
          <Numero icone={<Wallet />} rotulo="Saldo dos últimos 30 dias" tom="primary" para="/financeiro">
            <NumeroAnimado valor={entradas - saidas} formato={(n) => brl(n).replace(/,\d\d$/, "")} className="text-[1.35rem] md:text-2xl" />
          </Numero>
        ) : (
          <Numero icone={<CalendarDays />} rotulo="Eventos nos próximos 30 dias" tom="primary" para="/agenda">
            <NumeroAnimado valor={proximos.filter((e) => parseData(e.data) <= addDias(h, 30)).length} />
          </Numero>
        )}
        <Numero icone={<Users />} rotulo="Famílias cadastradas" tom="sun" para="/criancas">
          <NumeroAnimado valor={new Set(criancas.flatMap((c) => c.responsaveis.map((r) => r.telefone))).size} />
        </Numero>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Salas */}
        <ItemCascata className="rounded-3xl border bg-card p-5 shadow-sm md:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Salas agora</h2>
              <p className="text-sm text-muted-foreground">Toque numa criança para ver a ficha</p>
            </div>
            <Button asChild variant="ghost" size="sm" className="rounded-xl"><Link to="/checkin">Check-in <ArrowRight /></Link></Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {salas.map((s, i) => {
              const daSala = ativos.filter((k) => k.salaId === s.id)
              return (
                <motion.div key={s.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...mola, delay: 0.15 + i * 0.05 }} className="rounded-2xl bg-muted/60 p-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold"><span className="size-2.5 rounded-full" style={{ background: s.cor }} />{s.nome}</div>
                      <div className="text-xs text-muted-foreground">{faixaTexto(s)}{s.capacidade ? ` · ${daSala.length} de ${s.capacidade}` : ""}</div>
                    </div>
                    <div className="font-display text-3xl font-extrabold tabular"><NumeroAnimado valor={daSala.length} /></div>
                  </div>
                  <div className="mt-3 flex min-h-9 -space-x-2">
                    {daSala.map((k) => {
                      const c = criancas.find((x) => x.id === k.criancaId)!
                      return (
                        <motion.button key={k.id} whileHover={{ y: -4, zIndex: 10 }} transition={mola} onClick={() => abrirFicha(c.id)} title={c.nome} className="relative rounded-2xl ring-2 ring-muted">
                          <AvatarCrianca crianca={c} className="size-9 rounded-xl text-xs" />
                          {c.alergias && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-destructive ring-2 ring-card" />}
                        </motion.button>
                      )
                    })}
                    {daSala.length === 0 && <span className="text-sm text-muted-foreground">Sala vazia</span>}
                  </div>
                </motion.div>
              )
            })}
          </div>
          {comAlergia.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {comAlergia.map((c, i) => (
                <motion.button key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.06 }} onClick={() => abrirFicha(c.id)} className="flex items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/8 px-3 py-2.5 text-left text-sm transition-colors hover:bg-destructive/12">
                  <TriangleAlert className="size-4 shrink-0 text-destructive" />
                  <span className="min-w-0 flex-1"><b>{primeiroNome(c.nome)}</b> ({salaDe(ativos, c.id)}): alergia a <b className="text-destructive">{c.alergias}</b></span>
                </motion.button>
              ))}
            </div>
          )}
        </ItemCascata>

        <div className="flex flex-col gap-6">
          {/* Agenda */}
          <ItemCascata className="rounded-3xl border bg-card p-5 shadow-sm md:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Próximos eventos</h2>
              <Button asChild variant="ghost" size="sm" className="rounded-xl"><Link to="/agenda">Agenda <ArrowRight /></Link></Button>
            </div>
            <div className="flex flex-col">
              {proximos.slice(0, 4).map((e) => {
                const d = parseData(e.data)
                return (
                  <div key={e.id} className="flex items-center gap-3 border-t py-3 first:border-t-0">
                    <div className="w-12 shrink-0 rounded-xl bg-warm py-1.5 text-center">
                      <div className="font-display text-lg font-extrabold leading-none tabular">{d.getDate()}</div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{MESES[d.getMonth()]}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{e.titulo}</div>
                      <div className="text-xs text-muted-foreground">{DIAS[d.getDay()]} · {textoHorario(e)}{e.local ? ` · ${e.local}` : ""}</div>
                    </div>
                  </div>
                )
              })}
              {proximos.length === 0 && <p className="py-4 text-sm text-muted-foreground"><CalendarDays className="mb-1 inline size-4" /> Nenhum evento marcado.</p>}
            </div>
          </ItemCascata>

          {/* Aniversariantes */}
          {aniversariantes.length > 0 && (
            <ItemCascata className="relative overflow-clip rounded-3xl border bg-warm p-5 md:p-6">
              <motion.div aria-hidden className="absolute -right-3 -top-3 text-sun" animate={{ rotate: [0, 8, -6, 0] }} transition={{ duration: 3, repeat: Infinity }}>
                <Cake className="size-16 opacity-30" />
              </motion.div>
              <h2 className="relative mb-3 text-lg font-bold">Aniversariantes do mês</h2>
              <div className="relative flex flex-col gap-2">
                {aniversariantes.map((c) => {
                  const d = parseData(c.nascimento)
                  const ehHoje = d.getDate() === h.getDate()
                  return (
                    <button key={c.id} onClick={() => abrirFicha(c.id)} className="flex items-center gap-3 rounded-2xl p-1.5 text-left transition-colors hover:bg-background/60">
                      <AvatarCrianca crianca={c} className="size-10" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{c.nome}</div>
                        <div className="text-xs text-muted-foreground">dia {d.getDate()} · {ehHoje || d.getDate() < h.getDate() ? "fez" : "faz"} {idade(c.nascimento) + (d.getDate() > h.getDate() ? 1 : 0)} anos</div>
                      </div>
                      {ehHoje && <span className="rounded-full bg-sun px-2.5 py-1 text-xs font-bold text-sun-foreground">Hoje! 🎉</span>}
                    </button>
                  )
                })}
              </div>
            </ItemCascata>
          )}
        </div>
      </div>
    </Cascata>
  )
}

function salaDe(ativos: { criancaId: string; sala: string }[], id: string) {
  return ativos.find((k) => k.criancaId === id)?.sala
}

const TONS = {
  success: "bg-success/12 text-success",
  destructive: "bg-destructive/12 text-destructive",
  primary: "bg-primary/10 text-primary",
  sun: "bg-sun/25 text-sun-foreground dark:text-sun",
  muted: "bg-muted text-muted-foreground",
}

function Numero({ icone, rotulo, tom, para, children }: { icone: ReactNode; rotulo: string; tom: keyof typeof TONS; para?: string; children: ReactNode }) {
  const corpo = (
    <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={mola} className="relative flex h-full flex-col gap-3 overflow-hidden rounded-3xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-lg md:p-5">
      <span aria-hidden className={cn("pointer-events-none absolute -right-8 -top-8 size-28 rounded-full opacity-70 blur-2xl", TONS[tom])} />
      <div className={cn("relative grid size-11 place-items-center rounded-2xl [&_svg]:size-5", TONS[tom])}>{icone}</div>
      <div className="relative">
        <div className="font-display text-3xl font-extrabold leading-none">{children}</div>
        <div className="mt-1.5 text-sm text-muted-foreground">{rotulo}</div>
      </div>
    </motion.div>
  )
  return <ItemCascata>{para ? <Link to={para} className="block h-full rounded-3xl">{corpo}</Link> : corpo}</ItemCascata>
}
