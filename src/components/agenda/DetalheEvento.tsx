import { useMemo, useState } from "react"
import { motion } from "motion/react"
import { toast } from "sonner"
import { AlignLeft, CalendarDays, Clock, Loader2, MapPin, Pencil, Plus, Repeat, Trash2, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useApp, useEquipe, type ModoSerie } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { descreverRepeticao, ocorrenciasEntre, textoHorario, tituloDia, type Ocorrencia } from "@/lib/agenda"
import { parseData } from "@/lib/format"
import { cn } from "@/lib/utils"
import { corDoTipo, estiloCheio, useTiposEvento } from "./comum"
import { EscolherModo } from "./EscolherModo"

export function DetalheEvento({ ocorrencia, fechar, editar }: { ocorrencia: Ocorrencia | null; fechar: () => void; editar: (o: Ocorrencia) => void }) {
  const { eventos, locais, excluirEvento, inscrever } = useApp()
  const equipe = useEquipe()
  const tipos = useTiposEvento()
  const [perguntar, setPerguntar] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  // acompanha as mudanças (ex.: depois de inscrever, o dia vira um evento à parte da série)
  const o = useMemo(() => {
    if (!ocorrencia) return null
    const d = parseData(ocorrencia.data)
    const mesmo = (x: Ocorrencia) => x.chave === ocorrencia.chave || (!!ocorrencia.serieId && x.serieId === ocorrencia.serieId && x.dataNaSerie === ocorrencia.dataNaSerie)
    return ocorrenciasEntre(eventos, d, d).find(mesmo) ?? ocorrencia
  }, [ocorrencia, eventos])
  const e = o?.evento
  const serie = o?.serieId ? eventos.find((x) => x.id === o.serieId) : undefined
  const local = e?.localId ? locais.find((l) => l.id === e.localId) : undefined
  const cor = e ? corDoTipo(tipos, e.tipo) : "#6366f1"

  const apagar = async (modo: ModoSerie) => {
    if (!o) return
    setOcupado(true)
    try {
      await excluirEvento(o, modo)
      toast.success(modo === "este" || !serie ? "Evento excluído" : "Eventos excluídos")
      setPerguntar(false)
      setConfirmar(false)
      fechar()
    } catch (err) {
      toast.error(mensagemErro(err))
    } finally {
      setOcupado(false)
    }
  }

  const lotado = !!e && e.vagas > 0 && e.inscritos >= e.vagas
  const pct = e && e.vagas ? Math.min(100, (e.inscritos / e.vagas) * 100) : 0

  return (
    <>
      <Dialog open={!!o && !perguntar} onOpenChange={(v) => { if (!v && !perguntar) { setConfirmar(false); fechar() } }}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl p-0 sm:max-w-md">
          {o && e && (
            <>
              <div className="relative overflow-hidden rounded-t-3xl px-6 pb-5 pt-7" style={estiloCheio(cor)}>
                <div aria-hidden className="pontilhado absolute inset-0 opacity-40" />
                <DialogHeader className="relative text-left">
                  <span className="w-fit rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur">{e.tipo}</span>
                  <DialogTitle className="font-display text-2xl leading-tight text-white">{e.titulo}</DialogTitle>
                  <DialogDescription className="text-white/85">{tituloDia(o.data)}</DialogDescription>
                </DialogHeader>
              </div>
              <div className="grid gap-3.5 px-6 pb-6 pt-1 text-sm">
                <Info icone={<Clock />}>{textoHorario(e)}</Info>
                {e.local && (
                  <Info icone={<MapPin />}>
                    <span className="flex items-center gap-2">{local && <span className="size-2.5 rounded-full" style={{ background: local.cor }} />}{e.local}</span>
                    {local?.descricao && <span className="block text-xs text-muted-foreground">{local.descricao}</span>}
                  </Info>
                )}
                {serie && <Info icone={<Repeat />}>{descreverRepeticao(serie)}{o.evento.id !== serie.id && <span className="block text-xs text-muted-foreground">Esse dia foi alterado em relação aos outros.</span>}</Info>}
                {e.descricao && <Info icone={<AlignLeft />}><span className="whitespace-pre-line">{e.descricao}</span></Info>}
                {e.vagas > 0 ? (
                  <Info icone={<Users />}>
                    <div className="flex justify-between text-xs">
                      <span><b>{e.inscritos}</b> de {e.vagas} inscritos{serie ? " nesse dia" : ""}</span>
                      <span className={cn("font-semibold", lotado ? "text-destructive" : pct > 80 ? "text-warning" : "text-success")}>{lotado ? "Lotado" : `${e.vagas - e.inscritos} vagas`}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div className={cn("h-full rounded-full", lotado ? "bg-destructive" : pct > 80 ? "bg-warning" : "bg-primary")} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
                    </div>
                    {equipe && !lotado && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2.5 rounded-xl"
                        disabled={ocupado}
                        onClick={async () => {
                          setOcupado(true)
                          try { await inscrever(o); toast.success("Inscrição adicionada") } catch (err) { toast.error(mensagemErro(err)) } finally { setOcupado(false) }
                        }}
                      >
                        <Plus /> Inscrever uma pessoa
                      </Button>
                    )}
                  </Info>
                ) : (
                  <Info icone={<CalendarDays />}><span className="text-muted-foreground">Aberto a todos, sem inscrição.</span></Info>
                )}

                {equipe && (
                  <div className="mt-2 flex items-center justify-between gap-2 border-t pt-4">
                    {confirmar ? (
                      <div className="flex items-center gap-2">
                        <Button variant="destructive" size="sm" className="rounded-xl" disabled={ocupado} onClick={() => void apagar("todos")}>{ocupado && <Loader2 className="animate-spin" />} Excluir de vez</Button>
                        <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => setConfirmar(false)}>Não</Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" className="rounded-xl text-destructive hover:text-destructive" onClick={() => (serie ? setPerguntar(true) : setConfirmar(true))}>
                        <Trash2 /> Excluir
                      </Button>
                    )}
                    <Button size="sm" className="rounded-xl" onClick={() => editar(o)}><Pencil /> Editar</Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <EscolherModo
        aberto={perguntar}
        titulo="Excluir evento recorrente"
        modos={["este", "seguintes", "todos"]}
        ocupado={ocupado}
        perigo
        aoEscolher={(m) => void apagar(m)}
        aoCancelar={() => setPerguntar(false)}
      />
    </>
  )
}

function Info({ icone, children }: { icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[22px_1fr] items-start gap-3">
      <span className="mt-0.5 text-muted-foreground [&_svg]:size-4">{icone}</span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
