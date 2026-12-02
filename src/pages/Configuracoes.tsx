import { useEffect, useMemo, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { ArrowDown, ArrowUp, Building2, CalendarDays, DoorOpen, EyeOff, Loader2, MapPin, Pencil, Plus, QrCode, Settings, Trash2, TriangleAlert, Users, Wallet, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useApp, useIgrejaAtual } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { faixaTexto, limiteIdade } from "@/lib/format"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { CATEGORIAS_PADRAO, TIPOS_EVENTO_PADRAO, type Igreja, type Local, type Sala } from "@/lib/types"
import { CabecalhoPagina, Interruptor } from "@/components/comum"
import { Campo } from "@/components/janelas/Janelas"

type Aba = "salas" | "locais" | "igreja" | "checkin" | "listas"
const ABAS: { id: Aba; rotulo: string; icone: ReactNode }[] = [
  { id: "salas", rotulo: "Salas", icone: <DoorOpen className="size-4" /> },
  { id: "locais", rotulo: "Locais", icone: <MapPin className="size-4" /> },
  { id: "checkin", rotulo: "Check-in", icone: <QrCode className="size-4" /> },
  { id: "listas", rotulo: "Agenda e caixa", icone: <CalendarDays className="size-4" /> },
  { id: "igreja", rotulo: "Igreja", icone: <Building2 className="size-4" /> },
]

export default function Configuracoes() {
  const igreja = useIgrejaAtual()
  const [params, setParams] = useSearchParams()
  const pedida = params.get("aba")
  const aba: Aba = ABAS.some((a) => a.id === pedida) ? (pedida as Aba) : "salas"
  const setAba = (a: Aba) => setParams(a === "salas" ? {} : { aba: a }, { replace: true })
  if (!igreja) return null
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={<Settings />} titulo="Configurações" descricao={`Como o Aprisco funciona na ${igreja.nome}.`} />
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex gap-1 rounded-2xl bg-muted p-1">
          {ABAS.map((a) => (
            <button key={a.id} onClick={() => setAba(a.id)} className={cn("relative flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors", aba === a.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {aba === a.id && <motion.span layoutId="aba-config" transition={mola} className="absolute inset-0 rounded-xl bg-background shadow-sm" />}
              <span className="relative flex items-center gap-2">{a.icone}{a.rotulo}</span>
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={aba} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          {aba === "salas" && <ConfigSalas />}
          {aba === "locais" && <ConfigLocais />}
          {aba === "checkin" && <ConfigCheckin igreja={igreja} />}
          {aba === "listas" && <ConfigListas igreja={igreja} />}
          {aba === "igreja" && <ConfigIgreja igreja={igreja} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ---------------- Salas ---------------- */
const CORES_SALA = ["#f59e0b", "#ec4899", "#10b981", "#6366f1", "#0ea5e9", "#ef4444", "#8b5cf6", "#14b8a6", "#f97316", "#64748b"]

/** Faixas de idade (em meses) que nenhuma sala ativa cobre, até a maior idade configurada */
function lacunas(salas: Sala[]) {
  const ativas = salas.filter((s) => s.ativa)
  if (!ativas.length) return []
  const fim = Math.max(...ativas.map((s) => s.idadeMaxMeses))
  const buracos: { de: number; ate: number }[] = []
  let inicio: number | null = null
  for (let m = 0; m <= fim; m++) {
    const coberto = ativas.some((s) => m >= s.idadeMinMeses && m <= s.idadeMaxMeses)
    if (!coberto && inicio === null) inicio = m
    if (coberto && inicio !== null) { buracos.push({ de: inicio, ate: m - 1 }); inicio = null }
  }
  return buracos
}

function ConfigSalas() {
  const { salas, checkins, salvarSala, reordenarSalas } = useApp()
  const [editando, setEditando] = useState<Sala | "nova" | null>(null)
  const ordenadas = useMemo(() => [...salas].sort((a, b) => a.ordem - b.ordem), [salas])
  const buracos = lacunas(salas)
  const naSala = (id: string) => checkins.filter((k) => k.salaId === id && !k.saida).length

  const mover = async (i: number, d: -1 | 1) => {
    const ids = ordenadas.map((s) => s.id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    try { await reordenarSalas(ids) } catch (e) { toast.error(mensagemErro(e)) }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">
          No check-in, a criança vai para a primeira sala da lista que cobre a idade dela. A equipe pode trocar na hora ou deixar uma sala fixa na ficha.
        </p>
        <Button className="rounded-xl" onClick={() => setEditando("nova")}><Plus /> Nova sala</Button>
      </div>

      <AnimatePresence>
        {buracos.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
              <div>
                <b>Idades sem sala:</b> {buracos.map((b) => faixaTexto({ idadeMinMeses: b.de, idadeMaxMeses: b.ate })).join(", ")}.
                {" "}Crianças nessas idades vão pedir para a equipe escolher a sala no check-in.
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col gap-2">
        <AnimatePresence initial={true} mode="popLayout">
          {ordenadas.map((s, i) => (
            <motion.div
              layout
              key={s.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { ...mola, delay: Math.min(i * 0.04, 0.3) } }}
              exit={{ opacity: 0, x: 30 }}
              transition={mola}
              className={cn("flex items-center gap-3 rounded-3xl border bg-card p-3 shadow-sm", !s.ativa && "opacity-60")}
            >
              <div className="flex flex-col">
                <Button size="icon" variant="ghost" className="size-7 rounded-lg" disabled={i === 0} aria-label="Subir" onClick={() => void mover(i, -1)}><ArrowUp /></Button>
                <Button size="icon" variant="ghost" className="size-7 rounded-lg" disabled={i === ordenadas.length - 1} aria-label="Descer" onClick={() => void mover(i, 1)}><ArrowDown /></Button>
              </div>
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-sm" style={{ background: `linear-gradient(140deg, ${s.cor}, color-mix(in oklab, ${s.cor} 70%, black))` }}>
                <DoorOpen className="size-5" />
              </div>
              <button className="min-w-0 flex-1 text-left" onClick={() => setEditando(s)}>
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="truncate font-semibold">{s.nome}</span>
                  {!s.ativa && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground"><EyeOff className="size-3" /> desativada</span>}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                  <span>{faixaTexto(s)}</span>
                  <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{naSala(s.id)}{s.capacidade ? ` de ${s.capacidade}` : " agora"}</span>
                  {s.local && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{s.local}</span>}
                </div>
              </button>
              <Interruptor
                ligado={s.ativa}
                rotulo={s.ativa ? "Desativar sala" : "Ativar sala"}
                aoMudar={async (v) => { try { await salvarSala({ id: s.id, ativa: v }) } catch (e) { toast.error(mensagemErro(e)) } }}
              />
              <Button size="icon" variant="ghost" className="size-9 rounded-xl" aria-label={`Editar ${s.nome}`} onClick={() => setEditando(s)}><Pencil /></Button>
            </motion.div>
          ))}
        </AnimatePresence>
        {ordenadas.length === 0 && (
          <div className="rounded-3xl border-2 border-dashed p-8 text-center text-sm text-muted-foreground">Nenhuma sala ainda. Crie a primeira.</div>
        )}
      </div>
      <EditarSala sala={editando} fechar={() => setEditando(null)} />
    </div>
  )
}

function CampoIdade({ id, rotulo, meses, maximo, setMeses }: { id: string; rotulo: string; meses: number; maximo: boolean; setMeses: (m: number) => void }) {
  const inicial = limiteIdade(meses, maximo)
  const [n, setN] = useState(String(inicial.n))
  const [u, setU] = useState<"anos" | "meses">(inicial.u)
  useEffect(() => {
    const v = Math.max(0, Math.floor(Number(n) || 0))
    setMeses(u === "meses" ? v : maximo ? v * 12 + 11 : v * 12)
  }, [n, u, maximo, setMeses])
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="flex gap-2">
        <Input id={id} type="number" inputMode="numeric" min={0} max={u === "anos" ? 99 : 300} value={n} onChange={(e) => setN(e.target.value)} className="h-10 w-20 rounded-xl" />
        <Select value={u} onValueChange={(v) => setU(v as "anos" | "meses")}>
          <SelectTrigger className="h-10 flex-1 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="anos">anos</SelectItem><SelectItem value="meses">meses</SelectItem></SelectContent>
        </Select>
      </div>
    </div>
  )
}

function EditarSala({ sala, fechar }: { sala: Sala | "nova" | null; fechar: () => void }) {
  const { salvarSala, removerSala, salas } = useApp()
  const atual = sala && sala !== "nova" ? sala : null
  const [min, setMin] = useState(0)
  const [max, setMax] = useState(35)
  const [cor, setCor] = useState(CORES_SALA[0])
  const [ativa, setAtiva] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [apagar, setApagar] = useState(false)
  const [abertura, setAbertura] = useState(0)

  useEffect(() => {
    if (!sala) return
    setApagar(false)
    setAbertura((n) => n + 1)
    if (sala === "nova") {
      const maior = Math.max(-1, ...salas.map((s) => s.idadeMaxMeses))
      setMin(maior + 1)
      setMax(maior + 36)
      setCor(CORES_SALA[salas.length % CORES_SALA.length])
      setAtiva(true)
    } else {
      setMin(sala.idadeMinMeses)
      setMax(sala.idadeMaxMeses)
      setCor(sala.cor)
      setAtiva(sala.ativa)
    }
  }, [sala]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={!!sala} onOpenChange={(v) => !v && fechar()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        {sala && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl">{atual ? `Editar ${atual.nome}` : "Nova sala"}</DialogTitle>
              <DialogDescription>A faixa de idade decide para qual sala a criança vai no check-in.</DialogDescription>
            </DialogHeader>
            <form
              key={atual?.id ?? "nova"}
              className="grid gap-4"
              onSubmit={async (e) => {
                e.preventDefault()
                if (max < min) return void toast.error("A idade final precisa ser maior que a inicial.")
                const f = new FormData(e.currentTarget)
                const g = (k: string) => String(f.get(k) ?? "").trim()
                const cap = Number(g("sala-capacidade"))
                setSalvando(true)
                try {
                  await salvarSala({
                    id: atual?.id, nome: g("sala-nome"), idadeMinMeses: min, idadeMaxMeses: max,
                    capacidade: cap > 0 ? Math.floor(cap) : null, cor, local: g("sala-local"), descricao: g("sala-descricao"), ativa,
                  })
                  toast.success(atual ? "Sala atualizada" : "Sala criada")
                  fechar()
                } catch (err) {
                  toast.error(mensagemErro(err))
                } finally {
                  setSalvando(false)
                }
              }}
            >
              <Campo id="sala-nome" rotulo="Nome" required defaultValue={atual?.nome} placeholder="Ex.: Babies, Kids, Juniores" />
              <div className="grid grid-cols-2 gap-3">
                <CampoIdade key={`min-${abertura}`} id="sala-min" rotulo="A partir de" meses={min} maximo={false} setMeses={setMin} />
                <CampoIdade key={`max-${abertura}`} id="sala-max" rotulo="Até (inclusive)" meses={max} maximo setMeses={setMax} />
              </div>
              <motion.p key={`${min}-${max}`} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className={cn("-mt-2 text-sm", max < min ? "text-destructive" : "text-muted-foreground")}>
                {max < min ? "A idade final está antes da inicial." : <>Faixa: <b className="text-foreground">{faixaTexto({ idadeMinMeses: min, idadeMaxMeses: max })}</b></>}
              </motion.p>
              <div className="grid grid-cols-2 gap-3">
                <Campo id="sala-capacidade" rotulo="Capacidade (opcional)" type="number" inputMode="numeric" min={1} defaultValue={atual?.capacidade ?? ""} placeholder="Sem limite" />
                <Campo id="sala-local" rotulo="Local" defaultValue={atual?.local} placeholder="Ex.: 2º andar" />
              </div>
              <div className="grid gap-1.5">
                <Label>Cor</Label>
                <div className="flex flex-wrap gap-2">
                  {CORES_SALA.map((c) => (
                    <motion.button
                      key={c}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setCor(c)}
                      aria-label={`Cor ${c}`}
                      className={cn("grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-background transition-shadow", cor === c && "ring-2 ring-foreground")}
                      style={{ background: c }}
                    >
                      {cor === c && <motion.span layoutId="cor-sala" className="size-2.5 rounded-full bg-white" />}
                    </motion.button>
                  ))}
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="sala-descricao">Descrição (opcional)</Label>
                <Textarea id="sala-descricao" name="sala-descricao" rows={2} defaultValue={atual?.descricao} placeholder="Ex.: currículo, professores, materiais" className="rounded-xl" />
              </div>
              <label className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
                <div>
                  <div className="text-sm font-semibold">Sala ativa</div>
                  <div className="text-xs text-muted-foreground">Desativada, ela some do check-in mas o histórico continua.</div>
                </div>
                <Interruptor ligado={ativa} rotulo="Sala ativa" aoMudar={setAtiva} />
              </label>

              <DialogFooter className="gap-2 sm:justify-between">
                {atual ? (
                  apagar ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        className="rounded-xl"
                        onClick={async () => {
                          try { await removerSala(atual.id); toast.success("Sala excluída"); fechar() } catch (e) { toast.error(mensagemErro(e)) }
                        }}
                      >
                        Excluir de vez
                      </Button>
                      <Button type="button" variant="ghost" className="rounded-xl" onClick={() => setApagar(false)}>Não</Button>
                    </div>
                  ) : (
                    <Button type="button" variant="ghost" className="rounded-xl text-destructive hover:text-destructive" onClick={() => setApagar(true)}><Trash2 /> Excluir</Button>
                  )
                ) : <span />}
                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={fechar}>Cancelar</Button>
                  <Button type="submit" disabled={salvando || max < min} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
                </div>
              </DialogFooter>
              {apagar && (
                <p className="-mt-2 text-xs text-muted-foreground">O histórico de presenças mantém o nome da sala. Crianças com essa sala fixa voltam para a sala pela idade.</p>
              )}
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/* ---------------- Check-in ---------------- */
function ConfigCheckin({ igreja }: { igreja: Igreja }) {
  const salvarIgreja = useApp((s) => s.salvarIgreja)
  const opcoes: { chave: "exigir_celebracao" | "bloquear_sala_lotada" | "permitir_saida_manual"; titulo: string; texto: string }[] = [
    { chave: "exigir_celebracao", titulo: "Exigir celebração aberta", texto: "O check-in só funciona se a celebração da sala da criança estiver aberta." },
    { chave: "bloquear_sala_lotada", titulo: "Bloquear sala lotada", texto: "Quando a sala chega na capacidade, o check-in pede para escolher outra sala." },
    { chave: "permitir_saida_manual", titulo: "Equipe pode fazer saída sem código", texto: "Desligado, só o administrador consegue entregar uma criança sem o código." },
  ]
  return (
    <div className="flex flex-col gap-3">
      {opcoes.map((o, i) => (
        <motion.label
          key={o.chave}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
          className="flex cursor-pointer items-center justify-between gap-4 rounded-3xl border bg-card p-4 shadow-sm"
        >
          <div>
            <div className="font-semibold">{o.titulo}</div>
            <div className="text-sm text-muted-foreground">{o.texto}</div>
          </div>
          <Interruptor
            ligado={igreja[o.chave]}
            rotulo={o.titulo}
            aoMudar={async (v) => {
              try { await salvarIgreja({ [o.chave]: v }); toast.success("Salvo") } catch (e) { toast.error(mensagemErro(e)) }
            }}
          />
        </motion.label>
      ))}
    </div>
  )
}

/* ---------------- Listas: tipos de evento e categorias ---------------- */
function EditorLista({ titulo, icone, itens, padrao, aoSalvar }: { titulo: string; icone: ReactNode; itens: string[]; padrao: string[]; aoSalvar: (l: string[]) => Promise<void> }) {
  const [novo, setNovo] = useState("")
  const salvar = async (l: string[]) => {
    try { await aoSalvar(l) } catch (e) { toast.error(mensagemErro(e)) }
  }
  return (
    <div className="flex flex-col gap-3 rounded-3xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">{icone}{titulo}</div>
        <button className="text-xs font-medium text-muted-foreground hover:text-foreground" onClick={() => void salvar(padrao)}>Restaurar padrão</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <AnimatePresence initial={false}>
          {itens.map((t) => (
            <motion.span layout key={t} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pl-3 pr-1 text-sm font-medium">
              {t}
              <button aria-label={`Remover ${t}`} disabled={itens.length <= 1} onClick={() => void salvar(itens.filter((x) => x !== t))} className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-destructive disabled:opacity-30">
                <X className="size-3.5" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const v = novo.trim()
          if (!v) return
          if (itens.some((x) => x.toLowerCase() === v.toLowerCase())) return void toast.error("Já existe")
          setNovo("")
          void salvar([...itens, v])
        }}
      >
        <Input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Adicionar…" className="h-9 rounded-xl" />
        <Button type="submit" size="sm" variant="outline" className="h-9 rounded-xl"><Plus /> Adicionar</Button>
      </form>
    </div>
  )
}

function ConfigListas({ igreja }: { igreja: Igreja }) {
  const salvarIgreja = useApp((s) => s.salvarIgreja)
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <EditorLista titulo="Tipos de evento" icone={<CalendarDays className="size-4 text-primary" />} itens={igreja.tipos_evento} padrao={TIPOS_EVENTO_PADRAO} aoSalvar={(l) => salvarIgreja({ tipos_evento: l })} />
      <EditorLista titulo="Categorias de entrada" icone={<Wallet className="size-4 text-success" />} itens={igreja.categorias_entrada} padrao={CATEGORIAS_PADRAO.entrada} aoSalvar={(l) => salvarIgreja({ categorias_entrada: l })} />
      <EditorLista titulo="Categorias de saída" icone={<Wallet className="size-4 text-destructive" />} itens={igreja.categorias_saida} padrao={CATEGORIAS_PADRAO.saida} aoSalvar={(l) => salvarIgreja({ categorias_saida: l })} />
      <p className="text-sm text-muted-foreground lg:col-span-3">Remover um item não apaga eventos ou lançamentos antigos; ele só deixa de aparecer nas opções.</p>
    </div>
  )
}

/* ---------------- Dados da igreja ---------------- */
function ConfigIgreja({ igreja }: { igreja: Igreja }) {
  const salvarIgreja = useApp((s) => s.salvarIgreja)
  const [salvando, setSalvando] = useState(false)
  return (
    <form
      key={igreja.id}
      className="grid max-w-xl gap-4 rounded-3xl border bg-card p-5 shadow-sm"
      onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const g = (k: string) => String(f.get(k) ?? "").trim()
        setSalvando(true)
        try {
          await salvarIgreja({ nome: g("cfg-nome"), cidade: g("cfg-cidade"), telefone: g("cfg-telefone"), endereco: g("cfg-endereco") })
          toast.success("Dados da igreja salvos")
        } catch (err) {
          toast.error(mensagemErro(err))
        } finally {
          setSalvando(false)
        }
      }}
    >
      <Campo id="cfg-nome" rotulo="Nome da igreja" required defaultValue={igreja.nome} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="cfg-cidade" rotulo="Cidade" defaultValue={igreja.cidade} placeholder="Ex.: Rio de Janeiro - RJ" />
        <Campo id="cfg-telefone" rotulo="Telefone / WhatsApp" inputMode="tel" defaultValue={igreja.telefone} />
      </div>
      <Campo id="cfg-endereco" rotulo="Endereço" defaultValue={igreja.endereco} placeholder="Rua, número, bairro" />
      <Button type="submit" disabled={salvando} className="justify-self-end rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
    </form>
  )
}

/* ---------------- Locais ---------------- */
function ConfigLocais() {
  const { locais, eventos, salvarLocal, reordenarLocais } = useApp()
  const [editando, setEditando] = useState<Local | "novo" | null>(null)
  const ordenados = useMemo(() => [...locais].sort((a, b) => a.ordem - b.ordem), [locais])
  const hojeIso = new Date().toISOString().slice(0, 10)
  const usoDe = (id: string) => eventos.filter((e) => e.localId === id && (e.repetir !== "nao" || e.data >= hojeIso)).length

  const mover = async (i: number, d: -1 | 1) => {
    const ids = ordenados.map((l) => l.id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    try { await reordenarLocais(ids) } catch (e) { toast.error(mensagemErro(e)) }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">
          Onde os eventos acontecem: templo, salão, salas, chácara. Eles aparecem ao criar um evento, servem de filtro na agenda e avisam quando dois eventos caem no mesmo lugar e horário.
        </p>
        <Button className="rounded-xl" onClick={() => setEditando("novo")}><Plus /> Novo local</Button>
      </div>
      <div className="flex flex-col gap-2">
        <AnimatePresence initial={true} mode="popLayout">
          {ordenados.map((l, i) => {
            const uso = usoDe(l.id)
            return (
              <motion.div
                layout
                key={l.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { ...mola, delay: Math.min(i * 0.04, 0.3) } }}
                exit={{ opacity: 0, x: 30 }}
                transition={mola}
                className={cn("flex items-center gap-3 rounded-3xl border bg-card p-3 shadow-sm", !l.ativo && "opacity-60")}
              >
                <div className="flex flex-col">
                  <Button size="icon" variant="ghost" className="size-7 rounded-lg" disabled={i === 0} aria-label="Subir" onClick={() => void mover(i, -1)}><ArrowUp /></Button>
                  <Button size="icon" variant="ghost" className="size-7 rounded-lg" disabled={i === ordenados.length - 1} aria-label="Descer" onClick={() => void mover(i, 1)}><ArrowDown /></Button>
                </div>
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-sm" style={{ background: `linear-gradient(140deg, ${l.cor}, color-mix(in oklab, ${l.cor} 70%, black))` }}>
                  <MapPin className="size-5" />
                </div>
                <button className="min-w-0 flex-1 text-left" onClick={() => setEditando(l)}>
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="truncate font-semibold">{l.nome}</span>
                    {!l.ativo && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground"><EyeOff className="size-3" /> desativado</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{uso === 0 ? "nenhum evento" : `${uso} evento${uso > 1 ? "s" : ""} marcado${uso > 1 ? "s" : ""}`}</span>
                    {l.capacidade && <span className="inline-flex items-center gap-1"><Users className="size-3.5" />até {l.capacidade} pessoas</span>}
                    {l.descricao && <span className="truncate">{l.descricao}</span>}
                  </div>
                </button>
                <Interruptor
                  ligado={l.ativo}
                  rotulo={l.ativo ? "Desativar local" : "Ativar local"}
                  aoMudar={async (v) => { try { await salvarLocal({ id: l.id, ativo: v }) } catch (e) { toast.error(mensagemErro(e)) } }}
                />
                <Button size="icon" variant="ghost" className="size-9 rounded-xl" aria-label={`Editar ${l.nome}`} onClick={() => setEditando(l)}><Pencil /></Button>
              </motion.div>
            )
          })}
        </AnimatePresence>
        {ordenados.length === 0 && (
          <div className="rounded-3xl border-2 border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum local ainda. Cadastre o primeiro.</div>
        )}
      </div>
      <EditarLocal local={editando} fechar={() => setEditando(null)} uso={editando && editando !== "novo" ? usoDe(editando.id) : 0} />
    </div>
  )
}

function EditarLocal({ local, fechar, uso }: { local: Local | "novo" | null; fechar: () => void; uso: number }) {
  const { salvarLocal, removerLocal, locais } = useApp()
  const atual = local && local !== "novo" ? local : null
  const [cor, setCor] = useState(CORES_SALA[3])
  const [ativo, setAtivo] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [apagar, setApagar] = useState(false)

  useEffect(() => {
    if (!local) return
    setApagar(false)
    setCor(local === "novo" ? CORES_SALA[locais.length % CORES_SALA.length] : local.cor)
    setAtivo(local === "novo" ? true : local.ativo)
  }, [local]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={!!local} onOpenChange={(v) => !v && fechar()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md">
        {local && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl">{atual ? `Editar ${atual.nome}` : "Novo local"}</DialogTitle>
              <DialogDescription>Um lugar onde a igreja faz cultos, reuniões ou eventos.</DialogDescription>
            </DialogHeader>
            <form
              key={atual?.id ?? "novo"}
              className="grid gap-4"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const g = (k: string) => String(f.get(k) ?? "").trim()
                const cap = Number(g("local-capacidade"))
                setSalvando(true)
                try {
                  await salvarLocal({ id: atual?.id, nome: g("local-nome"), descricao: g("local-descricao"), capacidade: cap > 0 ? Math.floor(cap) : null, cor, ativo })
                  toast.success(atual ? "Local atualizado" : "Local criado")
                  fechar()
                } catch (err) {
                  toast.error(mensagemErro(err))
                } finally {
                  setSalvando(false)
                }
              }}
            >
              <Campo id="local-nome" rotulo="Nome" required maxLength={60} defaultValue={atual?.nome} placeholder="Ex.: Templo, Salão social, Sala 3" />
              <Campo id="local-descricao" rotulo="Onde fica / observação (opcional)" maxLength={300} defaultValue={atual?.descricao} placeholder="Ex.: 2º andar, ao lado da cantina" />
              <Campo id="local-capacidade" rotulo="Capacidade (opcional)" type="number" inputMode="numeric" min={1} defaultValue={atual?.capacidade ?? ""} placeholder="Sem limite" />
              <div className="grid gap-1.5">
                <Label>Cor</Label>
                <div className="flex flex-wrap gap-2">
                  {CORES_SALA.map((c) => (
                    <motion.button
                      key={c}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setCor(c)}
                      aria-label={`Cor ${c}`}
                      className={cn("grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-background transition-shadow", cor === c && "ring-2 ring-foreground")}
                      style={{ background: c }}
                    >
                      {cor === c && <motion.span layoutId="cor-local" className="size-2.5 rounded-full bg-white" />}
                    </motion.button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
                <div>
                  <div className="text-sm font-semibold">Local ativo</div>
                  <div className="text-xs text-muted-foreground">Desativado, ele some das opções de novos eventos.</div>
                </div>
                <Interruptor ligado={ativo} rotulo="Local ativo" aoMudar={setAtivo} />
              </label>
              <DialogFooter className="gap-2 sm:justify-between">
                {atual ? (
                  apagar ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        className="rounded-xl"
                        onClick={async () => {
                          try { await removerLocal(atual.id); toast.success("Local excluído"); fechar() } catch (e) { toast.error(mensagemErro(e)) }
                        }}
                      >
                        Excluir de vez
                      </Button>
                      <Button type="button" variant="ghost" className="rounded-xl" onClick={() => setApagar(false)}>Não</Button>
                    </div>
                  ) : (
                    <Button type="button" variant="ghost" className="rounded-xl text-destructive hover:text-destructive" onClick={() => setApagar(true)}><Trash2 /> Excluir</Button>
                  )
                ) : <span />}
                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={fechar}>Cancelar</Button>
                  <Button type="submit" disabled={salvando} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
                </div>
              </DialogFooter>
              {apagar && (
                <p className="-mt-2 text-xs text-muted-foreground">
                  {uso > 0 ? `${uso} evento${uso > 1 ? "s continuam" : " continua"} na agenda com o nome "${atual?.nome}", só sem o vínculo com o cadastro.` : "Nenhum evento marcado usa esse local."}
                </p>
              )}
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
