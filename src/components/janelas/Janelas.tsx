import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react"
import { AnimatePresence, motion, useAnimationControls } from "motion/react"
import { toast } from "sonner"
import {
  ArrowLeftRight, Check, ClipboardList, HandHeart, History, KeyRound, Loader2, Pencil, Phone, ScanLine, Search, Send, ShieldAlert,
  ShieldCheck, ShieldX, Trash2, TriangleAlert, UserPlus, X,
} from "lucide-react"
import { mensagemErro } from "@/lib/supabase"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useJanelas, useSalasAtivas } from "@/lib/store"
import { faixaTexto, fmtData, fmtDiaIso, fmtHora, hoje, idadeTexto, isoData, primeiroNome, salaDaCrianca, soDigitos } from "@/lib/format"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { ROTULO_OCORRENCIA, type Checkin, type Crianca, type Ocorrencia, type Responsavel, type Sala, type TipoOcorrencia } from "@/lib/types"
import { AlertaAlergia, AvatarCrianca, EtiquetaSeguranca, Foto, TrocarFoto } from "@/components/comum"
import { JanelaConvite } from "@/components/Convite"
import { LeitorQR } from "@/components/LeitorQR"

export function Janelas() {
  return (
    <>
      <JanelaCheckin />
      <JanelaSaida />
      <JanelaNovaCrianca />
      <JanelaFicha />
    </>
  )
}

const conteudo = "max-h-[92dvh] overflow-y-auto sm:max-w-lg rounded-3xl"
const PARENTESCOS = ["Mãe", "Pai", "Avó", "Avô", "Tia", "Tio", "Madrinha", "Padrinho", "Outro"]

function VistoAnimado() {
  return (
    <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...mola, delay: 0.05 }} className="grid size-14 place-items-center rounded-full bg-success text-white shadow-lg shadow-success/30">
      <motion.svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.25, ease: "easeOut" }} />
      </motion.svg>
    </motion.div>
  )
}

/** Todas as crianças da mesma família do responsável (mesma conta ou mesmo telefone) */
export function familiaDe(criancas: Crianca[], responsavelId: string) {
  const r = criancas.flatMap((c) => c.responsaveis).find((x) => x.id === responsavelId)
  if (!r) return { responsavel: null, filhos: [] as Crianca[] }
  const fone = soDigitos(r.telefone)
  const mesmo = (x: Responsavel) => x.id === r.id || (!!r.usuarioId && x.usuarioId === r.usuarioId) || (fone.length >= 8 && soDigitos(x.telefone) === fone)
  return { responsavel: r, filhos: criancas.filter((c) => c.responsaveis.some(mesmo)) }
}

/* ---------------- Check-in ---------------- */
function JanelaCheckin() {
  const aberta = useJanelas((s) => s.checkin)
  const abrir = useJanelas((s) => s.abrirCheckin)
  const abrirNova = useJanelas((s) => s.abrirNovaCrianca)
  const { criancas, checkins, celebracoes, fazerCheckin, anotarCheckin } = useApp()
  const [busca, setBusca] = useState("")
  const [familia, setFamilia] = useState<string | null>(null)
  const [leitor, setLeitor] = useState(false)
  const [feito, setFeito] = useState<Checkin | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [obs, setObs] = useState("")
  const [escolher, setEscolher] = useState<Crianca | null>(null)
  const salas = useSalasAtivas()

  useEffect(() => { if (aberta) { setBusca(""); setFeito(null); setOcupado(null); setFamilia(null); setObs(""); setEscolher(null) } }, [aberta])

  const salasAbertas = useMemo(() => new Set(celebracoes.filter((c) => !c.fechadaEm).map((c) => c.salaId)), [celebracoes])
  const ocupacao = useMemo(() => {
    const m = new Map<string, number>()
    for (const k of checkins) if (!k.saida && k.salaId) m.set(k.salaId, (m.get(k.salaId) ?? 0) + 1)
    return m
  }, [checkins])
  const lotada = (s: Sala) => !!s.capacidade && (ocupacao.get(s.id) ?? 0) >= s.capacidade

  const entrar = async (c: Crianca, salaId?: string) => {
    setOcupado(c.id)
    try {
      const k = await fazerCheckin(c.id, "", salaId)
      setFeito(k)
      setEscolher(null)
      setObs(k.observacao)
      toast.success(`${primeiroNome(c.nome)} está na sala ${k.sala}`)
    } catch (e) {
      toast.error(mensagemErro(e))
      // sala lotada ou sem sala para a idade: oferece as outras salas
      const codigo = (e as { code?: string }).code
      if (codigo === "P0003" || codigo === "P0004") setEscolher(c)
    } finally {
      setOcupado(null)
    }
  }
  const dentro = useMemo(() => new Set(checkins.filter((k) => !k.saida).map((k) => k.criancaId)), [checkins])
  const fam = useMemo(() => (familia ? familiaDe(criancas, familia) : null), [familia, criancas])
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const base = fam ? fam.filhos : criancas
    return base
      .filter((c) => fam || !dentro.has(c.id))
      .filter((c) => !q || c.nome.toLowerCase().includes(q) || c.responsaveis.some((r) => r.nome.toLowerCase().includes(q)))
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }, [criancas, dentro, busca, fam])

  const crianca = feito && criancas.find((c) => c.id === feito.criancaId)

  const concluir = async (proxima: boolean) => {
    if (feito && obs.trim() && obs.trim() !== feito.observacao) {
      try { await anotarCheckin(feito.id, obs) } catch (e) { toast.error(mensagemErro(e)) }
    }
    if (proxima) { setFeito(null); setBusca(""); setObs("") } else abrir(false)
  }

  return (
    <Dialog open={aberta} onOpenChange={abrir}>
      <DialogContent className={conteudo}>
        <AnimatePresence mode="wait" initial={false}>
          {escolher && !feito ? (
            <motion.div key="sala" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">Em qual sala {primeiroNome(escolher.nome)} vai ficar?</DialogTitle>
                <DialogDescription>
                  {idadeTexto(escolher.nascimento)}.{" "}
                  {salaDaCrianca(escolher, salas) ? `Pela idade, seria ${salaDaCrianca(escolher, salas)!.nome}.` : "Nenhuma sala cobre essa idade; escolha uma."}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-2">
                {salas.map((s, i) => {
                  const n = ocupacao.get(s.id) ?? 0
                  const cheia = lotada(s)
                  return (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                      whileTap={{ scale: 0.97 }}
                      disabled={!!ocupado}
                      onClick={() => void entrar(escolher, s.id)}
                      className={cn("flex flex-col gap-1 rounded-2xl border p-3 text-left transition-colors hover:border-primary/50", salaDaCrianca(escolher, salas)?.id === s.id && "border-primary ring-2 ring-primary/15")}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-semibold"><span className="size-2.5 shrink-0 rounded-full" style={{ background: s.cor }} />{s.nome}</span>
                      <span className="text-xs text-muted-foreground">{faixaTexto(s)}</span>
                      <span className={cn("text-xs font-semibold", cheia ? "text-destructive" : "text-muted-foreground")}>
                        {n}{s.capacidade ? ` de ${s.capacidade}` : ""} na sala{cheia ? " · lotada" : ""}
                      </span>
                      {ocupado === escolher.id && <Loader2 className="size-4 animate-spin text-primary" />}
                    </motion.button>
                  )
                })}
              </div>
              {salas.length === 0 && <p className="text-sm text-muted-foreground">Esta igreja ainda não tem salas. O administrador cria em Configurações.</p>}
              <Button variant="outline" className="rounded-xl" onClick={() => setEscolher(null)}>Voltar</Button>
            </motion.div>
          ) : !feito ? (
            <motion.div key="busca" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">Quem está chegando?</DialogTitle>
                <DialogDescription>Busque pelo nome da criança ou do responsável, ou leia o QR da família.</DialogDescription>
              </DialogHeader>
              {salasAbertas.size === 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
                  <div>Nenhuma celebração aberta. O check-in funciona, mas fica fora da lista do culto.</div>
                </div>
              )}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: Laura ou Carla" className="h-11 rounded-xl pl-9" />
                </div>
                <Button variant="outline" className="h-11 rounded-xl" onClick={() => setLeitor(true)}><ScanLine /> <span className="max-sm:hidden">Ler QR</span></Button>
              </div>
              <AnimatePresence>
                {fam?.responsavel && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="flex items-center gap-3 rounded-2xl bg-primary/8 p-2.5">
                      <Foto caminho={fam.responsavel.foto} nome={fam.responsavel.nome} className="size-10 rounded-xl" />
                      <div className="min-w-0 flex-1 text-sm">
                        <div className="text-xs text-muted-foreground">Família de</div>
                        <div className="truncate font-semibold">{fam.responsavel.nome}</div>
                      </div>
                      <Button size="icon" variant="ghost" className="size-8 rounded-xl" aria-label="Ver todas as crianças" onClick={() => setFamilia(null)}><X /></Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="-mx-2 flex max-h-[46dvh] flex-col overflow-y-auto">
                <AnimatePresence initial={false}>
                  {lista.map((c, i) => {
                    const sala = salaDaCrianca(c, salas)
                    const jaDentro = dentro.has(c.id)
                    return (
                      <motion.div
                        layout
                        key={c.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.03, 0.3) } }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        className="flex items-center gap-1 rounded-2xl transition-colors hover:bg-accent"
                      >
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          disabled={!!ocupado || jaDentro}
                          onClick={() => (sala ? void entrar(c) : setEscolher(c))}
                          className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left disabled:opacity-60"
                        >
                          <AvatarCrianca crianca={c} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold">{c.nome}</div>
                            <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                              <span>{idadeTexto(c.nascimento)} → {sala ? sala.nome : <b className="text-warning">escolher sala</b>}</span>
                              {jaDentro ? (
                                <span className="text-xs font-semibold text-success">já está na sala</span>
                              ) : sala && lotada(sala) ? (
                                <span className="text-xs font-semibold text-destructive">sala lotada</span>
                              ) : sala && salasAbertas.size > 0 && !salasAbertas.has(sala.id) && (
                                <span className="text-xs font-semibold text-warning">sala sem celebração aberta</span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap gap-1"><AlertaAlergia crianca={c} compacto /></div>
                          </div>
                          {ocupado === c.id && <Loader2 className="size-5 animate-spin text-primary" />}
                        </motion.button>
                        {!jaDentro && (
                          <Button size="icon" variant="ghost" className="mr-1 size-9 shrink-0 rounded-xl text-muted-foreground" aria-label="Escolher outra sala" title="Escolher outra sala" disabled={!!ocupado} onClick={() => setEscolher(c)}>
                            <ArrowLeftRight />
                          </Button>
                        )}
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
                {lista.length === 0 && <p className="px-2 py-8 text-center text-sm text-muted-foreground">Nenhuma criança encontrada fora das salas.</p>}
              </div>
              <Button variant="outline" className="rounded-xl" onClick={() => { abrir(false); abrirNova(true) }}>
                <UserPlus /> Criança nova? Cadastrar
              </Button>
              <LeitorQR
                aberto={leitor}
                setAberto={setLeitor}
                titulo="QR da família"
                texto="Aponte para o QR que o responsável mostra no celular."
                aoLer={(lido) => {
                  if (lido.tipo !== "familia") return void toast.error("Esse é o QR da etiqueta. Para entrar, use o QR da família.")
                  const f = familiaDe(criancas, lido.responsavelId)
                  if (!f.responsavel) return void toast.error("Família não encontrada nesta igreja.")
                  setBusca("")
                  setFamilia(lido.responsavelId)
                }}
              />
            </motion.div>
          ) : (
            crianca && (
              <motion.div key="ok" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4 text-center">
                <VistoAnimado />
                <DialogHeader className="items-center">
                  <DialogTitle className="font-display text-xl">Check-in feito!</DialogTitle>
                  <DialogDescription>
                    Cole a etiqueta em {primeiroNome(crianca.nome)}.
                    {crianca.responsaveis[0] && ` ${primeiroNome(crianca.responsaveis[0].nome)} recebe o mesmo código no celular.`}
                  </DialogDescription>
                </DialogHeader>
                <motion.div initial={{ opacity: 0, y: 16, rotate: -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...mola, delay: 0.2 }} className="w-full text-left">
                  <EtiquetaSeguranca checkin={feito} crianca={crianca} />
                </motion.div>
                <div className="grid w-full gap-1.5 text-left">
                  <Label htmlFor="obs-checkin">Recado para a sala (opcional)</Label>
                  <Textarea id="obs-checkin" value={obs} onChange={(e) => setObs(e.target.value)} rows={2} placeholder="Ex.: não come pipoca; está resfriada" className="rounded-xl" />
                </div>
                <DialogFooter className="w-full gap-2 sm:justify-between">
                  <Button variant="outline" className="rounded-xl" onClick={() => void concluir(true)}>Próxima criança</Button>
                  <Button className="rounded-xl" onClick={() => void concluir(false)}>Concluir</Button>
                </DialogFooter>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}

/** Foto da criança ao lado da foto de quem vai buscar, para conferir na porta */
function Conferencia({ crianca, responsavel }: { crianca: Crianca; responsavel?: Responsavel }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {[
        { rotulo: "Criança", el: <AvatarCrianca crianca={crianca} className="aspect-square size-auto w-full rounded-2xl text-2xl" />, nome: crianca.nome },
        {
          rotulo: "Quem busca",
          el: responsavel ? <Foto caminho={responsavel.foto} nome={responsavel.nome} cor="#64748b" className="aspect-square size-auto w-full rounded-2xl text-2xl" /> : <div className="aspect-square w-full rounded-2xl bg-muted" />,
          nome: responsavel?.nome ?? "—",
        },
      ].map((x, i) => (
        <motion.div key={x.rotulo + (i === 1 ? responsavel?.id : "")} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...mola, delay: i * 0.06 }} className="flex flex-col gap-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{x.rotulo}</div>
          {x.el}
          <div className="truncate text-sm font-semibold">{x.nome}</div>
        </motion.div>
      ))}
    </div>
  )
}

function EscolherQuemBusca({ crianca, valor, setValor }: { crianca: Crianca; valor: string; setValor: (v: string) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label>Quem está buscando</Label>
      <Select value={valor} onValueChange={setValor}>
        <SelectTrigger className="h-11 w-full rounded-xl"><SelectValue placeholder="Escolha" /></SelectTrigger>
        <SelectContent>
          {crianca.responsaveis.map((r) => (
            <SelectItem key={r.id ?? r.nome} value={r.id ?? r.nome}>{r.nome} ({r.parentesco})</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/* ---------------- Saída com código ---------------- */
function JanelaSaida() {
  const { aberta, checkinId } = useJanelas((s) => s.saida)
  const abrir = useJanelas((s) => s.abrirSaida)
  const { criancas, checkins, fazerSaida, fazerSaidaManual } = useApp()
  const [codigo, setCodigo] = useState("")
  const [quem, setQuem] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [leitor, setLeitor] = useState(false)
  const [manual, setManual] = useState(false)
  const [motivo, setMotivo] = useState("")
  const tremer = useAnimationControls()

  useEffect(() => { if (aberta) { setCodigo(""); setQuem(""); setEnviando(false); setManual(false); setMotivo("") } }, [aberta])

  const ativo = codigo.length === 4 ? checkins.find((k) => !k.saida && k.codigo === codigo) : undefined
  const outraCrianca = ativo && checkinId && ativo.id !== checkinId
  const valido = ativo && !outraCrianca
  const crianca = ativo && criancas.find((c) => c.id === ativo.criancaId)
  const checkinEsperado = checkinId ? checkins.find((k) => k.id === checkinId) : undefined
  const esperado = checkinEsperado && criancas.find((c) => c.id === checkinEsperado.criancaId)
  const alvo = (valido && crianca) || (manual && esperado) || undefined
  const responsavel = alvo ? alvo.responsaveis.find((r) => (r.id ?? r.nome) === quem) : undefined

  useEffect(() => {
    if (codigo.length === 4 && !valido) tremer.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.45 } })
  }, [codigo, valido, tremer])
  useEffect(() => { if (alvo?.responsaveis[0]) setQuem((q) => q || (alvo.responsaveis[0].id ?? alvo.responsaveis[0].nome)) }, [alvo])

  const entregar = async () => {
    if (!alvo || !responsavel) return
    setEnviando(true)
    try {
      if (manual && checkinEsperado) await fazerSaidaManual(checkinEsperado.id, responsavel.nome, motivo)
      else if (ativo) await fazerSaida(ativo.id, codigo, responsavel.nome)
      abrir(false)
      toast.success(`${primeiroNome(alvo.nome)} foi entregue a ${responsavel.nome}`)
    } catch (e) {
      toast.error(mensagemErro(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={aberta} onOpenChange={(v) => abrir(v)}>
      <DialogContent className={conteudo}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Saída {esperado ? `de ${primeiroNome(esperado.nome)}` : "da criança"}</DialogTitle>
          <DialogDescription>Peça o código ao responsável (está no celular dele e na etiqueta) ou leia o QR.</DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait" initial={false}>
          {!manual ? (
            <motion.div key="codigo" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="flex flex-col gap-4">
              <div className="flex items-center justify-center gap-3">
                <motion.label animate={tremer} className="relative flex gap-2.5" htmlFor="codigo-saida">
                  {[0, 1, 2, 3].map((i) => {
                    const ch = codigo[i]
                    const foco = i === codigo.length
                    return (
                      <motion.div
                        key={i}
                        animate={{ scale: ch ? [1, 1.08, 1] : 1 }}
                        transition={{ duration: 0.2 }}
                        className={cn(
                          "grid h-16 w-13 place-items-center rounded-2xl border-2 font-mono text-3xl font-bold transition-colors sm:w-14",
                          codigo.length === 4 ? (valido ? "border-success bg-success/10 text-success" : "border-destructive bg-destructive/10 text-destructive") : foco ? "border-primary bg-primary/5" : "border-input bg-muted/50",
                        )}
                      >
                        {ch ?? ""}
                      </motion.div>
                    )
                  })}
                  <input
                    id="codigo-saida"
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="characters"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4))}
                    className="absolute inset-0 cursor-text opacity-0"
                    aria-label="Código de retirada"
                  />
                </motion.label>
                <Button size="icon" variant="outline" className="size-12 shrink-0 rounded-2xl" aria-label="Ler QR da etiqueta" onClick={() => setLeitor(true)}><ScanLine /></Button>
              </div>

              <AnimatePresence mode="wait">
                {codigo.length === 4 && !valido && (
                  <motion.div key="erro" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/8 p-3 text-sm">
                    <ShieldX className="size-5 shrink-0 text-destructive" />
                    <div>
                      <b className="text-destructive">{outraCrianca ? "Esse código é de outra criança." : "Código não encontrado."}</b> Confira com o responsável. Não entregue a criança sem o código certo.
                    </div>
                  </motion.div>
                )}
                {valido && crianca && ativo && (
                  <motion.div key="ok" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={mola} className="flex flex-col gap-4 rounded-2xl border bg-muted/40 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm text-muted-foreground">{ativo.sala} · entrou às {fmtHora(ativo.entrada)}</div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><ShieldCheck className="size-3.5" /> Código confere</span>
                    </div>
                    <Conferencia crianca={crianca} responsavel={responsavel} />
                    <EscolherQuemBusca crianca={crianca} valor={quem} setValor={setQuem} />
                    <Button size="lg" className="rounded-xl bg-success text-white hover:bg-success/90" disabled={enviando || !responsavel} onClick={() => void entregar()}>
                      {enviando ? <Loader2 className="animate-spin" /> : <Check />} Confirmar entrega
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {esperado && !valido && (
                <button className="mx-auto text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => { setManual(true); setQuem("") }}>
                  O responsável está sem o código?
                </button>
              )}
            </motion.div>
          ) : (
            esperado && (
              <motion.div key="manual" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} className="flex flex-col gap-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
                  <div>Saída <b>sem código</b>. Confira as fotos e o documento de quem está buscando. Fica registrado com o seu nome e o motivo.</div>
                </div>
                <Conferencia crianca={esperado} responsavel={responsavel} />
                <EscolherQuemBusca crianca={esperado} valor={quem} setValor={setQuem} />
                <div className="grid gap-1.5">
                  <Label htmlFor="motivo-saida">Motivo</Label>
                  <Textarea id="motivo-saida" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} placeholder="Ex.: celular descarregou; conferi o documento" className="rounded-xl" />
                </div>
                <DialogFooter className="gap-2">
                  <Button variant="outline" className="rounded-xl" onClick={() => setManual(false)}><KeyRound /> Voltar ao código</Button>
                  <Button className="rounded-xl bg-warning text-white hover:bg-warning/90" disabled={enviando || !responsavel || motivo.trim().length < 3} onClick={() => void entregar()}>
                    {enviando ? <Loader2 className="animate-spin" /> : <Check />} Registrar saída
                  </Button>
                </DialogFooter>
              </motion.div>
            )
          )}
        </AnimatePresence>

        <LeitorQR
          aberto={leitor}
          setAberto={setLeitor}
          titulo="QR da etiqueta"
          texto="Aponte para o QR da etiqueta ou do celular do responsável."
          aoLer={(lido) => {
            if (lido.tipo !== "etiqueta") return void toast.error("Esse é o QR da família. Na saída, use o QR da etiqueta (código de retirada).")
            setCodigo(lido.codigo)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

/* ---------------- Nova criança ---------------- */
function JanelaNovaCrianca() {
  const aberta = useJanelas((s) => s.novaCrianca)
  const abrir = useJanelas((s) => s.abrirNovaCrianca)
  const abrirFicha = useJanelas((s) => s.abrirFicha)
  const addCrianca = useApp((s) => s.addCrianca)
  const [parentesco, setParentesco] = useState("Mãe")
  const [genero, setGenero] = useState<Crianca["genero"]>("")
  const [salvando, setSalvando] = useState(false)

  useEffect(() => { if (aberta) { setGenero(""); setParentesco("Mãe") } }, [aberta])

  return (
    <Dialog open={aberta} onOpenChange={abrir}>
      <DialogContent className={conteudo}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Cadastrar criança</DialogTitle>
          <DialogDescription>Leva menos de um minuto. A foto você coloca depois, na ficha.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            const g = (k: string) => String(f.get(k) ?? "").trim()
            setSalvando(true)
            try {
              const c = await addCrianca({
                nome: g("nome"),
                nascimento: g("nascimento"),
                genero,
                alergias: g("alergias"),
                diagnostico: g("diagnostico"),
                observacoes: g("observacoes"),
                salaId: null,
                responsaveis: [{ nome: g("responsavel"), parentesco, telefone: g("telefone"), email: g("email") || null }],
              })
              abrir(false)
              toast.success(`${primeiroNome(c.nome)} foi cadastrada. Seja bem-vinda!`)
              abrirFicha(c.id)
            } catch (err) {
              toast.error(mensagemErro(err))
            } finally {
              setSalvando(false)
            }
          }}
        >
          <Campo id="nome" rotulo="Nome completo" required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="nascimento" rotulo="Data de nascimento" type="date" required max={isoData(hoje())} />
            <EscolherGenero valor={genero} setValor={setGenero} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="alergias" rotulo="Alergias" placeholder="Deixe vazio se não tiver" />
            <Campo id="diagnostico" rotulo="Diagnóstico" placeholder="Ex.: autismo, TDAH" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea id="observacoes" name="observacoes" rows={2} placeholder="Remédios, cuidados, o que acalma a criança" className="rounded-xl" />
          </div>
          <div className="rounded-2xl bg-warm p-4">
            <div className="mb-3 text-sm font-semibold">Responsável principal</div>
            <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
              <Campo id="responsavel" rotulo="Nome" required />
              <div className="grid gap-1.5">
                <Label>Parentesco</Label>
                <Select value={parentesco} onValueChange={setParentesco}>
                  <SelectTrigger className="h-10 w-full rounded-xl bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>{PARENTESCOS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Campo id="telefone" rotulo="WhatsApp" inputMode="tel" placeholder="(11) 90000-0000" required />
              <Campo id="email" rotulo="E-mail (opcional)" type="email" placeholder="para ver o código no celular" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => abrir(false)}>Cancelar</Button>
            <Button type="submit" disabled={salvando} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar cadastro</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EscolherGenero({ valor, setValor }: { valor: Crianca["genero"]; setValor: (v: Crianca["genero"]) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label>Gênero</Label>
      <div className="grid h-10 grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {(["Feminino", "Masculino"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setValor(valor === g ? "" : g)}
            className={cn("relative rounded-lg text-sm font-medium transition-colors", valor === g ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {valor === g && <motion.span layoutId="genero-ativo" transition={mola} className="absolute inset-0 rounded-lg bg-background shadow-sm" />}
            <span className="relative">{g}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Campo({ id, rotulo, ...props }: { id: string; rotulo: string } & ComponentProps<"input">) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} name={id} className="h-10 rounded-xl bg-background" {...props} />
    </div>
  )
}

/* ---------------- Responsáveis na ficha ---------------- */
function ResponsaveisDaFicha({ crianca }: { crianca: Crianca }) {
  const addResponsavel = useApp((s) => s.addResponsavel)
  const [adicionando, setAdicionando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [parentesco, setParentesco] = useState("Mãe")
  const [convite, setConvite] = useState<{ aberta: boolean; r?: Responsavel }>({ aberta: false })

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Autorizados a buscar</div>
        {!adicionando && (
          <Button size="sm" variant="ghost" className="h-8 rounded-xl" onClick={() => setAdicionando(true)}><UserPlus /> Adicionar</Button>
        )}
      </div>
      <div className="flex flex-col divide-y rounded-2xl border">
        {crianca.responsaveis.map((r) => (
          <div key={r.id ?? r.nome} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5">
            {r.id ? (
              <TrocarFoto tipo="r" id={r.id}><Foto caminho={r.foto} nome={r.nome} cor="#64748b" className="size-11" /></TrocarFoto>
            ) : (
              <Foto nome={r.nome} cor="#64748b" />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{r.nome}</div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span>{r.parentesco}</span>
                <span className="inline-flex select-all items-center gap-1 font-mono"><Phone className="size-3" />{r.telefone}</span>
              </div>
            </div>
            {r.usuarioId ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2.5 py-1 text-xs font-semibold text-success"><ShieldCheck className="size-3.5" /> Usa o app</span>
            ) : r.email ? (
              <Button size="sm" variant="outline" className="h-8 rounded-xl" onClick={() => setConvite({ aberta: true, r })}><Send /> Convidar</Button>
            ) : (
              <span className="text-xs text-muted-foreground">Sem e-mail</span>
            )}
          </div>
        ))}
        <AnimatePresence>
          {adicionando && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="grid gap-3 overflow-hidden bg-warm/60 p-3"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const g = (k: string) => String(f.get(k) ?? "").trim()
                setSalvando(true)
                try {
                  await addResponsavel(crianca.id, { nome: g("nr-nome"), parentesco, telefone: g("nr-tel"), email: g("nr-email") || null })
                  toast.success("Responsável adicionado. Toque na foto para colocar a dele.")
                  setAdicionando(false)
                } catch (err) {
                  toast.error(mensagemErro(err))
                } finally {
                  setSalvando(false)
                }
              }}
            >
              <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
                <Campo id="nr-nome" rotulo="Nome" required />
                <div className="grid gap-1.5">
                  <Label>Parentesco</Label>
                  <Select value={parentesco} onValueChange={setParentesco}>
                    <SelectTrigger className="h-10 w-full rounded-xl bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>{PARENTESCOS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo id="nr-tel" rotulo="WhatsApp" inputMode="tel" required />
                <Campo id="nr-email" rotulo="E-mail (para usar o app)" type="email" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" className="rounded-xl" onClick={() => setAdicionando(false)}>Cancelar</Button>
                <Button type="submit" size="sm" disabled={salvando} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
      <JanelaConvite
        aberta={convite.aberta}
        setAberta={(v) => setConvite((c) => ({ ...c, aberta: v }))}
        inicial={{ nome: convite.r?.nome, email: convite.r?.email ?? "", telefone: convite.r?.telefone, papel: "responsavel" }}
        papeis={["responsavel"]}
      />
    </div>
  )
}

/* ---------------- Detalhe de uma presença ---------------- */
function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex gap-2 text-sm">
      <span className="w-24 shrink-0 text-muted-foreground">{rotulo}</span>
      <span className="min-w-0 flex-1 font-medium">{children}</span>
    </div>
  )
}

export function DetalhePresenca({ checkin: k }: { checkin: Checkin }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl bg-muted/50 p-3">
      <Linha rotulo="Etiqueta"><span className="font-mono tracking-wider">{k.codigo}</span> · {k.sala}</Linha>
      <Linha rotulo="Entrada">{fmtDiaIso(k.entrada)} às {fmtHora(k.entrada)}{k.registradoNome && <span className="font-normal text-muted-foreground"> · por {k.registradoNome}</span>}</Linha>
      <Linha rotulo="Saída">
        {k.saida ? (
          <>
            {fmtHora(k.saida)} com {k.retiradoPor}
            {k.entregueNome && <span className="font-normal text-muted-foreground"> · entregue por {k.entregueNome}</span>}
          </>
        ) : (
          <span className="text-success">ainda na sala</span>
        )}
      </Linha>
      {k.saidaManual && (
        <div className="mt-1 flex items-start gap-2 rounded-xl bg-warning/12 px-2.5 py-2 text-sm">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <div><b className="text-warning">Saída sem código.</b> {k.motivoSaida}</div>
        </div>
      )}
      {k.observacao && <Linha rotulo="Recado">{k.observacao}</Linha>}
    </div>
  )
}

/* ---------------- Intercorrências e decisões ---------------- */
const ICONE_OCORRENCIA: Record<TipoOcorrencia, ReactNode> = {
  intercorrencia: <TriangleAlert className="size-4" />,
  decisao: <HandHeart className="size-4" />,
}
const COR_OCORRENCIA: Record<TipoOcorrencia, string> = {
  intercorrencia: "bg-warning/15 text-warning",
  decisao: "bg-success/15 text-success",
}

export function ItemOcorrencia({ o, aoRemover }: { o: Ocorrencia; aoRemover?: () => void }) {
  return (
    <motion.li layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} className="flex gap-3 rounded-2xl border bg-card p-3">
      <div className={cn("grid size-9 shrink-0 place-items-center rounded-xl", COR_OCORRENCIA[o.tipo])}>{ICONE_OCORRENCIA[o.tipo]}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
          <b className="text-foreground">{ROTULO_OCORRENCIA[o.tipo]}</b>
          <span>{fmtDiaIso(o.criadoEm)} às {fmtHora(o.criadoEm)}</span>
          {o.autor && <span>· {o.autor}</span>}
        </div>
        <p className="mt-0.5 whitespace-pre-wrap text-sm">{o.descricao}</p>
      </div>
      {aoRemover && (
        <Button size="icon" variant="ghost" className="size-8 shrink-0 rounded-xl text-muted-foreground hover:text-destructive" aria-label="Apagar registro" onClick={aoRemover}><Trash2 /></Button>
      )}
    </motion.li>
  )
}

function NovaOcorrencia({ crianca, checkinId, aoSalvar }: { crianca: Crianca; checkinId?: string | null; aoSalvar: (o: TipoOcorrencia) => void }) {
  const addOcorrencia = useApp((s) => s.addOcorrencia)
  const [tipo, setTipo] = useState<TipoOcorrencia>("intercorrencia")
  const [texto, setTexto] = useState("")
  const [salvando, setSalvando] = useState(false)
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl bg-warm p-3"
      onSubmit={async (e) => {
        e.preventDefault()
        setSalvando(true)
        try {
          await addOcorrencia({ criancaId: crianca.id, checkinId, tipo, descricao: texto.trim() })
          toast.success(tipo === "decisao" ? "Decisão registrada. Glória a Deus!" : "Intercorrência registrada")
          setTexto("")
          aoSalvar(tipo)
        } catch (err) {
          toast.error(mensagemErro(err))
        } finally {
          setSalvando(false)
        }
      }}
    >
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-background p-1">
        {(["intercorrencia", "decisao"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTipo(t)} className={cn("relative flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors", tipo === t ? "text-foreground" : "text-muted-foreground")}>
            {tipo === t && <motion.span layoutId="tipo-ocorrencia" transition={mola} className={cn("absolute inset-0 rounded-lg", COR_OCORRENCIA[t])} />}
            <span className="relative flex items-center gap-1.5">{ICONE_OCORRENCIA[t]} {ROTULO_OCORRENCIA[t]}</span>
          </button>
        ))}
      </div>
      <Textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={3}
        required
        placeholder={tipo === "decisao" ? `Ex.: ${primeiroNome(crianca.nome)} aceitou Jesus no culto de hoje` : `Ex.: ${primeiroNome(crianca.nome)} caiu no pátio, ralou o joelho; limpamos e avisamos a mãe`}
        className="rounded-xl bg-background"
      />
      <Button type="submit" disabled={salvando || !texto.trim()} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Registrar</Button>
    </form>
  )
}

/* ---------------- Ficha da criança ---------------- */
type Aba = "ficha" | "presencas" | "registros"

function JanelaFicha() {
  const id = useJanelas((s) => s.fichaId)
  const abrirFicha = useJanelas((s) => s.abrirFicha)
  const abrirSaida = useJanelas((s) => s.abrirSaida)
  const { criancas, checkins, fazerCheckin, historicoCrianca, removerOcorrencia, sessao, papel } = useApp()
  const c = criancas.find((x) => x.id === id)
  const ativo = c && checkins.find((k) => k.criancaId === c.id && !k.saida)
  const salasFicha = useSalasAtivas()
  const salaFicha = c ? salaDaCrianca(c, salasFicha) : null
  const [aba, setAba] = useState<Aba>("ficha")
  const [editando, setEditando] = useState(false)
  const [hist, setHist] = useState<{ checkins: Checkin[]; ocorrencias: Ocorrencia[] } | null>(null)
  const [novoRegistro, setNovoRegistro] = useState(false)

  const recarregar = async (criancaId: string) => {
    try { setHist(await historicoCrianca(criancaId)) } catch (e) { toast.error(mensagemErro(e)) }
  }
  useEffect(() => {
    setAba("ficha"); setEditando(false); setHist(null); setNovoRegistro(false)
    if (id) void recarregar(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  // novo check-in/saída desta criança: atualiza o histórico
  const assinatura = c ? checkins.filter((k) => k.criancaId === c.id).map((k) => k.id + (k.saida ?? "")).join() : ""
  useEffect(() => { if (id && hist) void recarregar(id) }, [assinatura]) // eslint-disable-line react-hooks/exhaustive-deps

  const presencas = hist?.checkins.length ?? 0
  const registros = hist?.ocorrencias.length ?? 0
  const decisoes = hist?.ocorrencias.filter((o) => o.tipo === "decisao").length ?? 0
  const podeApagar = (o: Ocorrencia) => papel === "admin" || papel === "desenvolvedor" || o.criadoPor === sessao?.user.id

  return (
    <Dialog open={!!c} onOpenChange={(v) => !v && abrirFicha(null)}>
      <DialogContent className={conteudo}>
        {c && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <motion.div initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={mola}>
                <TrocarFoto tipo="c" id={c.id}><AvatarCrianca crianca={c} className="size-20 rounded-3xl text-xl" /></TrocarFoto>
              </motion.div>
              <DialogHeader className="min-w-0 text-left">
                <DialogTitle className="font-display text-xl">{c.nome}</DialogTitle>
                <DialogDescription>
                  {idadeTexto(c.nascimento)} · nasceu em {fmtData(c.nascimento)}{c.genero && ` · ${c.genero}`} · {salaFicha ? salaFicha.nome : "sem sala"}{c.salaId && salaFicha?.id === c.salaId ? " (fixa)" : ""}
                </DialogDescription>
              </DialogHeader>
            </div>
            <div className="flex flex-wrap gap-2">
              {ativo ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
                  <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" /><span className="relative size-2 rounded-full bg-success" /></span>
                  Na sala desde {fmtHora(ativo.entrada)}
                </span>
              ) : (
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">Fora do culto</span>
              )}
              {hist && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{presencas} {presencas === 1 ? "presença" : "presenças"}</span>}
              {decisoes > 0 && <span className="rounded-full bg-success/12 px-2.5 py-1 text-xs font-semibold text-success">{decisoes} {decisoes === 1 ? "decisão" : "decisões"}</span>}
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
              {([
                ["ficha", "Ficha", <ClipboardList key="i" className="size-4" />],
                ["presencas", "Presenças", <History key="i" className="size-4" />],
                ["registros", "Registros", <HandHeart key="i" className="size-4" />],
              ] as const).map(([a, rotulo, icone]) => (
                <button key={a} onClick={() => setAba(a)} className={cn("relative flex h-9 items-center justify-center gap-1.5 rounded-xl text-sm font-medium transition-colors", aba === a ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {aba === a && <motion.span layoutId="aba-ficha" transition={mola} className="absolute inset-0 rounded-xl bg-background shadow-sm" />}
                  <span className="relative flex items-center gap-1.5">{icone}<span className="max-[380px]:hidden">{rotulo}</span>{a === "registros" && registros > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{registros}</span>}</span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={aba + (editando ? "-e" : "")} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="flex flex-col gap-4">
                {aba === "ficha" && !editando && (
                  <>
                    <AlertaAlergia crianca={c} />
                    {c.observacoes && (
                      <div className="rounded-2xl bg-warm p-3 text-sm">
                        <div className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cuidados</div>
                        {c.observacoes}
                      </div>
                    )}
                    {ativo?.observacao && (
                      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3 text-sm">
                        <div className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-primary">Recado de hoje</div>
                        {ativo.observacao}
                      </div>
                    )}
                    <Button variant="outline" className="self-start rounded-xl" onClick={() => setEditando(true)}><Pencil /> Editar dados</Button>
                    <ResponsaveisDaFicha crianca={c} />
                  </>
                )}
                {aba === "ficha" && editando && <EditarCrianca crianca={c} aoTerminar={() => setEditando(false)} />}

                {aba === "presencas" && (
                  <div className="flex flex-col gap-2">
                    {!hist && <Loader2 className="mx-auto my-6 size-6 animate-spin text-muted-foreground" />}
                    {hist?.checkins.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma presença registrada ainda.</p>}
                    {hist?.checkins.map((k, i) => (
                      <motion.div key={k.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.03, 0.3) } }}>
                        <DetalhePresenca checkin={k} />
                      </motion.div>
                    ))}
                  </div>
                )}

                {aba === "registros" && (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">Intercorrências (quedas, choro, febre, briga…) e decisões espirituais. Os responsáveis veem estes registros no app.</p>
                    <AnimatePresence initial={false} mode="wait">
                      {novoRegistro ? (
                        <motion.div key="novo" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <NovaOcorrencia crianca={c} checkinId={ativo?.id} aoSalvar={() => { setNovoRegistro(false); void recarregar(c.id) }} />
                        </motion.div>
                      ) : (
                        <motion.div key="botao" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                          <Button className="w-full rounded-xl" onClick={() => setNovoRegistro(true)}><HandHeart /> Novo registro</Button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <ul className="flex flex-col gap-2">
                      <AnimatePresence initial={false}>
                        {hist?.ocorrencias.map((o) => (
                          <ItemOcorrencia
                            key={o.id}
                            o={o}
                            aoRemover={podeApagar(o) ? async () => {
                              try { await removerOcorrencia(o.id); await recarregar(c.id) } catch (e) { toast.error(mensagemErro(e)) }
                            } : undefined}
                          />
                        ))}
                      </AnimatePresence>
                    </ul>
                    {hist?.ocorrencias.length === 0 && !novoRegistro && <p className="py-2 text-center text-sm text-muted-foreground">Nada registrado. Que bom!</p>}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <DialogFooter className="gap-2">
              <Button variant="outline" className="rounded-xl" onClick={() => abrirFicha(null)}>Fechar</Button>
              {ativo ? (
                <Button className="rounded-xl" onClick={() => { abrirFicha(null); abrirSaida(true, ativo.id) }}>Fazer saída</Button>
              ) : (
                <Button
                  className="rounded-xl"
                  onClick={async () => {
                    try {
                      const k = await fazerCheckin(c.id)
                      toast.success(`${primeiroNome(c.nome)} está no ${k.sala} · código ${k.codigo}`)
                    } catch (e) {
                      toast.error(mensagemErro(e))
                    }
                  }}
                >
                  Fazer check-in
                </Button>
              )}
            </DialogFooter>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditarCrianca({ crianca: c, aoTerminar }: { crianca: Crianca; aoTerminar: () => void }) {
  const salvarCrianca = useApp((s) => s.salvarCrianca)
  const [genero, setGenero] = useState<Crianca["genero"]>(c.genero)
  const [salaFixa, setSalaFixa] = useState(c.salaId ?? "auto")
  const salas = useSalasAtivas()
  const [salvando, setSalvando] = useState(false)
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const g = (k: string) => String(f.get(k) ?? "").trim()
        setSalvando(true)
        try {
          await salvarCrianca(c.id, { nome: g("ed-nome"), nascimento: g("ed-nascimento"), genero, alergias: g("ed-alergias"), diagnostico: g("ed-diagnostico"), observacoes: g("ed-observacoes"), salaId: salaFixa === "auto" ? null : salaFixa })
          toast.success("Ficha atualizada")
          aoTerminar()
        } catch (err) {
          toast.error(mensagemErro(err))
        } finally {
          setSalvando(false)
        }
      }}
    >
      <Campo id="ed-nome" rotulo="Nome completo" defaultValue={c.nome} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="ed-nascimento" rotulo="Data de nascimento" type="date" defaultValue={c.nascimento} max={isoData(hoje())} required />
        <EscolherGenero valor={genero} setValor={setGenero} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="ed-alergias" rotulo="Alergias" defaultValue={c.alergias} placeholder="Deixe vazio se não tiver" />
        <Campo id="ed-diagnostico" rotulo="Diagnóstico" defaultValue={c.diagnostico} placeholder="Ex.: autismo, TDAH" />
      </div>
      <div className="grid gap-1.5">
        <Label>Sala</Label>
        <Select value={salaFixa} onValueChange={setSalaFixa}>
          <SelectTrigger className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Automática pela idade</SelectItem>
            {salas.map((s) => <SelectItem key={s.id} value={s.id}>Sempre {s.nome} ({faixaTexto(s)})</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Use a sala fixa quando a criança precisa ficar numa sala diferente da idade dela.</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="ed-observacoes">Cuidados e observações</Label>
        <Textarea id="ed-observacoes" name="ed-observacoes" defaultValue={c.observacoes} rows={3} className="rounded-xl" />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="rounded-xl" onClick={aoTerminar}>Cancelar</Button>
        <Button type="submit" disabled={salvando} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
      </div>
    </form>
  )
}

