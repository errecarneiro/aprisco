import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { CalendarDays, CalendarPlus, Clock, MapPin, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useEquipe, useIgrejaAtual } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { DIAS, hoje, isoData, MESES, MESES_LONGOS, parseData } from "@/lib/format"
import { mola } from "@/lib/motion"
import { TIPOS_EVENTO_PADRAO, type TipoEvento } from "@/lib/types"
import { cn } from "@/lib/utils"
import { CabecalhoPagina, NumeroAnimado } from "@/components/comum"
import { Campo } from "@/components/janelas/Janelas"

const CORES_TIPO = [
  "bg-primary/12 text-primary",
  "bg-success/14 text-success",
  "bg-sun/25 text-sun-foreground dark:text-sun",
  "bg-chart-5/15 text-chart-5",
  "bg-chart-4/14 text-chart-4",
  "bg-chart-2/15 text-chart-2",
  "bg-destructive/10 text-destructive",
]
/** Tipos de evento configurados pela igreja (com o padrão como reserva) */
function useTiposEvento() {
  const igreja = useIgrejaAtual()
  return igreja?.tipos_evento?.length ? igreja.tipos_evento : TIPOS_EVENTO_PADRAO
}
const corDoTipo = (tipos: string[], t: string) => {
  const i = tipos.indexOf(t)
  return CORES_TIPO[(i < 0 ? [...t].reduce((n, ch) => n + ch.charCodeAt(0), 0) : i) % CORES_TIPO.length]
}

export default function Agenda() {
  const { eventos, inscrever } = useApp()
  const equipe = useEquipe()
  const [novo, setNovo] = useState(false)
  const [tipo, setTipo] = useState<TipoEvento | "Todos">("Todos")
  const tipos = useTiposEvento()
  const h = hoje()

  const grupos = useMemo(() => {
    const fut = eventos
      .filter((e) => parseData(e.data) >= h && (tipo === "Todos" || e.tipo === tipo))
      .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
    const m = new Map<string, typeof fut>()
    fut.forEach((e) => {
      const d = parseData(e.data)
      const k = `${MESES_LONGOS[d.getMonth()]} de ${d.getFullYear()}`
      m.set(k, [...(m.get(k) ?? []), e])
    })
    return [...m.entries()]
  }, [eventos, tipo, h])

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={<CalendarDays />} titulo="Agenda" descricao="Cultos, ensaios e eventos da igreja" acoes={equipe && <Button onClick={() => setNovo(true)} className="h-11 rounded-2xl px-5"><CalendarPlus /> Novo evento</Button>} />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {["Todos", ...tipos].map((t) => (
          <button key={t} onClick={() => setTipo(t)} className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", tipo === t ? "text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground")}>
            {tipo === t && <motion.span layoutId="filtro-tipo" transition={mola} className="absolute inset-0 rounded-full bg-primary" />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tipo} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="flex flex-col gap-8">
          {grupos.map(([mes, lista]) => (
            <section key={mes}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{mes}</h2>
              <div className="relative flex flex-col gap-3 before:absolute before:bottom-4 before:left-[27px] before:top-4 before:w-0.5 before:rounded-full before:bg-border">
                {lista.map((e, i) => {
                  const d = parseData(e.data)
                  const pct = e.vagas ? Math.min(100, (e.inscritos / e.vagas) * 100) : 0
                  const lotado = e.vagas > 0 && e.inscritos >= e.vagas
                  const dias = Math.round((d.getTime() - h.getTime()) / 86400000)
                  return (
                    <motion.article key={e.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ ...mola, delay: i * 0.06 }} className="relative flex gap-4">
                      <div className="z-10 w-14 shrink-0 rounded-2xl border bg-card py-2 text-center shadow-sm">
                        <div className="font-display text-2xl font-extrabold leading-none tabular">{d.getDate()}</div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{MESES[d.getMonth()]}</div>
                      </div>
                      <motion.div whileHover={{ y: -2 }} transition={mola} className="min-w-0 flex-1 rounded-3xl border bg-card p-4 shadow-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", corDoTipo(tipos, e.tipo))}>{e.tipo}</span>
                          <span className="text-xs text-muted-foreground">{dias === 0 ? "hoje" : dias === 1 ? "amanhã" : `em ${dias} dias`}</span>
                        </div>
                        <h3 className="mt-1.5 text-lg font-bold">{e.titulo}</h3>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" />{DIAS[d.getDay()]} às {e.hora}</span>
                          <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />{e.local}</span>
                        </div>
                        {e.vagas > 0 ? (
                          <div className="mt-4 flex items-center gap-3">
                            <div className="flex-1">
                              <div className="mb-1.5 flex justify-between text-xs">
                                <span className="text-muted-foreground"><b className="text-foreground"><NumeroAnimado valor={e.inscritos} /></b> de {e.vagas} inscritos</span>
                                <span className={cn("font-semibold", lotado ? "text-destructive" : pct > 80 ? "text-warning" : "text-success")}>{lotado ? "Lotado" : `${e.vagas - e.inscritos} vagas`}</span>
                              </div>
                              <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                                <motion.div className={cn("h-full rounded-full", lotado ? "bg-destructive" : pct > 80 ? "bg-warning" : "bg-primary")} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, delay: 0.2 + i * 0.06, ease: [0.22, 1, 0.36, 1] }} />
                              </div>
                            </div>
                            {!lotado && equipe && (
                              <motion.div whileTap={{ scale: 0.9 }}>
                                <Button size="sm" variant="outline" className="rounded-xl" onClick={async () => { try { await inscrever(e.id); toast.success("Inscrição adicionada") } catch (err) { toast.error(mensagemErro(err)) } }}><Plus /> Inscrever</Button>
                              </motion.div>
                            )}
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-muted-foreground">Aberto a todos, sem inscrição.</p>
                        )}
                      </motion.div>
                    </motion.article>
                  )
                })}
              </div>
            </section>
          ))}
          {grupos.length === 0 && <p className="py-10 text-center text-muted-foreground">Nenhum evento desse tipo marcado.</p>}
        </motion.div>
      </AnimatePresence>

      <NovoEvento aberto={novo} setAberto={setNovo} />
    </div>
  )
}

function NovoEvento({ aberto, setAberto }: { aberto: boolean; setAberto: (v: boolean) => void }) {
  const addEvento = useApp((s) => s.addEvento)
  const tipos = useTiposEvento()
  const [tipo, setTipo] = useState<TipoEvento>(tipos[0])
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Novo evento</DialogTitle>
          <DialogDescription>Ele aparece na agenda e na área dos pais.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (ev) => {
            ev.preventDefault()
            const f = new FormData(ev.currentTarget)
            const g = (k: string) => String(f.get(k) ?? "").trim()
            try {
              await addEvento({ titulo: g("titulo"), data: g("data"), hora: g("hora"), local: g("local") || "Templo", tipo, vagas: Number(g("vagas")) || 0 })
              setAberto(false)
              toast.success("Evento criado")
            } catch (err) {
              toast.error(mensagemErro(err))
            }
          }}
        >
          <Campo id="titulo" rotulo="Nome do evento" placeholder="Ex.: Retiro de jovens" required />
          <div className="grid grid-cols-2 gap-4">
            <Campo id="data" rotulo="Data" type="date" required min={isoData(hoje())} />
            <Campo id="hora" rotulo="Horário" type="time" defaultValue="19:00" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Campo id="local" rotulo="Local" defaultValue="Templo" />
            <div className="grid gap-1.5">
              <Label>Tipo</Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as TipoEvento)}>
                <SelectTrigger className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{tipos.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Campo id="vagas" rotulo="Vagas (0 = sem inscrição)" type="number" min={0} defaultValue={0} />
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" className="rounded-xl">Criar evento</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
