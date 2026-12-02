import { useEffect, useMemo, useState, type ComponentProps } from "react"
import { AnimatePresence, motion, useAnimationControls } from "motion/react"
import { toast } from "sonner"
import { Check, Loader2, Phone, Search, Send, ShieldCheck, ShieldX, UserPlus } from "lucide-react"
import { mensagemErro } from "@/lib/supabase"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useJanelas } from "@/lib/store"
import { fmtData, fmtHora, hoje, idade, isoData, primeiroNome, salaPorIdade } from "@/lib/format"
import { mola } from "@/lib/motion"
import type { Checkin, Crianca, Responsavel } from "@/lib/types"
import { AlertaAlergia, AvatarCrianca, EtiquetaSeguranca } from "@/components/comum"
import { JanelaConvite } from "@/components/Convite"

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

function VistoAnimado() {
  return (
    <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...mola, delay: 0.05 }} className="grid size-14 place-items-center rounded-full bg-success text-white shadow-lg shadow-success/30">
      <motion.svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.25, ease: "easeOut" }} />
      </motion.svg>
    </motion.div>
  )
}

/* ---------------- Check-in ---------------- */
function JanelaCheckin() {
  const aberta = useJanelas((s) => s.checkin)
  const abrir = useJanelas((s) => s.abrirCheckin)
  const abrirNova = useJanelas((s) => s.abrirNovaCrianca)
  const { criancas, checkins, fazerCheckin } = useApp()
  const [busca, setBusca] = useState("")
  const [feito, setFeito] = useState<Checkin | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)

  useEffect(() => { if (aberta) { setBusca(""); setFeito(null); setOcupado(null) } }, [aberta])

  const dentro = useMemo(() => new Set(checkins.filter((k) => !k.saida).map((k) => k.criancaId)), [checkins])
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return criancas
      .filter((c) => !dentro.has(c.id))
      .filter((c) => !q || c.nome.toLowerCase().includes(q) || c.responsaveis.some((r) => r.nome.toLowerCase().includes(q)))
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }, [criancas, dentro, busca])

  const crianca = feito && criancas.find((c) => c.id === feito.criancaId)

  return (
    <Dialog open={aberta} onOpenChange={abrir}>
      <DialogContent className={conteudo}>
        <AnimatePresence mode="wait" initial={false}>
          {!feito ? (
            <motion.div key="busca" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">Quem está chegando?</DialogTitle>
                <DialogDescription>Busque pelo nome da criança ou do responsável.</DialogDescription>
              </DialogHeader>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: Laura ou Carla" className="h-11 rounded-xl pl-9" />
              </div>
              <div className="-mx-2 flex max-h-[46dvh] flex-col overflow-y-auto">
                <AnimatePresence initial={false}>
                  {lista.map((c, i) => (
                    <motion.button
                      layout
                      key={c.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.03, 0.3) } }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={!!ocupado}
                      onClick={async () => {
                        setOcupado(c.id)
                        try {
                          const k = await fazerCheckin(c.id)
                          setFeito(k)
                          toast.success(`${primeiroNome(c.nome)} está no ${k.sala}`)
                        } catch (e) {
                          toast.error(mensagemErro(e))
                        } finally {
                          setOcupado(null)
                        }
                      }}
                      className="flex items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-accent disabled:opacity-60"
                    >
                      <AvatarCrianca crianca={c} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{c.nome}</div>
                        <div className="text-sm text-muted-foreground">{idade(c.nascimento)} anos → {salaPorIdade(idade(c.nascimento))}</div>
                      </div>
                      {ocupado === c.id ? <Loader2 className="size-5 animate-spin text-primary" /> : <AlertaAlergia crianca={c} compacto />}
                    </motion.button>
                  ))}
                </AnimatePresence>
                {lista.length === 0 && <p className="px-2 py-8 text-center text-sm text-muted-foreground">Nenhuma criança encontrada fora das salas.</p>}
              </div>
              <Button variant="outline" className="rounded-xl" onClick={() => { abrir(false); abrirNova(true) }}>
                <UserPlus /> Criança nova? Cadastrar
              </Button>
            </motion.div>
          ) : (
            crianca && (
              <motion.div key="ok" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4 text-center">
                <VistoAnimado />
                <DialogHeader className="items-center">
                  <DialogTitle className="font-display text-xl">Check-in feito!</DialogTitle>
                  <DialogDescription>
                    Cole a etiqueta em {primeiroNome(crianca.nome)}. {primeiroNome(crianca.responsaveis[0].nome)} recebe o mesmo código no celular.
                  </DialogDescription>
                </DialogHeader>
                <motion.div initial={{ opacity: 0, y: 16, rotate: -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ ...mola, delay: 0.2 }} className="w-full text-left">
                  <EtiquetaSeguranca checkin={feito} crianca={crianca} />
                </motion.div>
                <DialogFooter className="w-full gap-2 sm:justify-between">
                  <Button variant="outline" className="rounded-xl" onClick={() => { setFeito(null); setBusca("") }}>Próxima criança</Button>
                  <Button className="rounded-xl" onClick={() => abrir(false)}>Concluir</Button>
                </DialogFooter>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------- Saída com código ---------------- */
function JanelaSaida() {
  const { aberta, checkinId } = useJanelas((s) => s.saida)
  const abrir = useJanelas((s) => s.abrirSaida)
  const { criancas, checkins, fazerSaida } = useApp()
  const [codigo, setCodigo] = useState("")
  const [quem, setQuem] = useState("")
  const [enviando, setEnviando] = useState(false)
  const tremer = useAnimationControls()

  useEffect(() => { if (aberta) { setCodigo(""); setQuem(""); setEnviando(false) } }, [aberta])

  const ativo = codigo.length === 4 ? checkins.find((k) => !k.saida && k.codigo === codigo) : undefined
  const outraCrianca = ativo && checkinId && ativo.id !== checkinId
  const valido = ativo && !outraCrianca
  const crianca = ativo && criancas.find((c) => c.id === ativo.criancaId)
  const esperado = checkinId && criancas.find((c) => c.id === checkins.find((k) => k.id === checkinId)?.criancaId)

  useEffect(() => {
    if (codigo.length === 4 && !valido) tremer.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.45 } })
  }, [codigo, valido, tremer])
  useEffect(() => { if (crianca) setQuem(crianca.responsaveis[0].nome) }, [crianca])

  return (
    <Dialog open={aberta} onOpenChange={(v) => abrir(v)}>
      <DialogContent className={conteudo}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Saída {esperado ? `de ${primeiroNome(esperado.nome)}` : "da criança"}</DialogTitle>
          <DialogDescription>Peça o código ao responsável. Ele está no celular dele (Área dos pais) e na etiqueta.</DialogDescription>
        </DialogHeader>

        <motion.label animate={tremer} className="relative mx-auto flex gap-2.5" htmlFor="codigo-saida">
          {[0, 1, 2, 3].map((i) => {
            const ch = codigo[i]
            const foco = i === codigo.length
            return (
              <motion.div
                key={i}
                animate={{ scale: ch ? [1, 1.08, 1] : 1 }}
                transition={{ duration: 0.2 }}
                className={`grid h-16 w-14 place-items-center rounded-2xl border-2 font-mono text-3xl font-bold transition-colors ${
                  codigo.length === 4 ? (valido ? "border-success bg-success/10 text-success" : "border-destructive bg-destructive/10 text-destructive") : foco ? "border-primary bg-primary/5" : "border-input bg-muted/50"
                }`}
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
              <div className="flex items-center gap-3">
                <AvatarCrianca crianca={crianca} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{crianca.nome}</div>
                  <div className="text-sm text-muted-foreground">{ativo.sala} · entrou às {fmtHora(ativo.entrada)}</div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><ShieldCheck className="size-3.5" /> Confere</span>
              </div>
              <div className="grid gap-1.5">
                <Label>Quem está buscando</Label>
                <Select value={quem} onValueChange={setQuem}>
                  <SelectTrigger className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {crianca.responsaveis.map((r) => (
                      <SelectItem key={r.nome} value={r.nome}>{r.nome} ({r.parentesco})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                size="lg"
                className="rounded-xl bg-success text-white hover:bg-success/90"
                disabled={enviando}
                onClick={async () => {
                  setEnviando(true)
                  try {
                    await fazerSaida(ativo.id, codigo, quem)
                    abrir(false)
                    toast.success(`${primeiroNome(crianca.nome)} foi entregue a ${quem}`)
                  } catch (e) {
                    toast.error(mensagemErro(e))
                  } finally {
                    setEnviando(false)
                  }
                }}
              >
                {enviando ? <Loader2 className="animate-spin" /> : <Check />} Confirmar entrega
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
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
  const [salvando, setSalvando] = useState(false)

  return (
    <Dialog open={aberta} onOpenChange={abrir}>
      <DialogContent className={conteudo}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Cadastrar criança</DialogTitle>
          <DialogDescription>Leva menos de um minuto. Dá para completar depois.</DialogDescription>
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
                alergias: g("alergias"),
                observacoes: g("observacoes"),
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
            <Campo id="alergias" rotulo="Alergias" placeholder="Deixe vazio se não tiver" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea id="observacoes" name="observacoes" rows={2} placeholder="Remédios, cuidados, necessidades especiais" className="rounded-xl" />
          </div>
          <div className="rounded-2xl bg-warm p-4">
            <div className="mb-3 text-sm font-semibold">Responsável principal</div>
            <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
              <Campo id="responsavel" rotulo="Nome" required />
              <div className="grid gap-1.5">
                <Label>Parentesco</Label>
                <Select value={parentesco} onValueChange={setParentesco}>
                  <SelectTrigger className="h-10 w-full rounded-xl bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Mãe", "Pai", "Avó", "Avô", "Tia", "Tio", "Madrinha", "Padrinho", "Outro"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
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

export function Campo({ id, rotulo, ...props }: { id: string; rotulo: string } & ComponentProps<"input">) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} name={id} className="h-10 rounded-xl bg-background" {...props} />
    </div>
  )
}

/* ---------------- Responsáveis na ficha ---------------- */
const PARENTESCOS = ["Mãe", "Pai", "Avó", "Avô", "Tia", "Tio", "Madrinha", "Padrinho", "Outro"]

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
                  toast.success("Responsável adicionado")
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

/* ---------------- Ficha da criança ---------------- */
function JanelaFicha() {
  const id = useJanelas((s) => s.fichaId)
  const abrirFicha = useJanelas((s) => s.abrirFicha)
  const abrirSaida = useJanelas((s) => s.abrirSaida)
  const { criancas, checkins, fazerCheckin } = useApp()
  const c = criancas.find((x) => x.id === id)
  const ativo = c && checkins.find((k) => k.criancaId === c.id && !k.saida)
  const presencas = c ? checkins.filter((k) => k.criancaId === c.id).length : 0

  return (
    <Dialog open={!!c} onOpenChange={(v) => !v && abrirFicha(null)}>
      <DialogContent className={conteudo}>
        {c && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <motion.div initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={mola}>
                <AvatarCrianca crianca={c} className="size-16 text-lg" />
              </motion.div>
              <DialogHeader className="min-w-0 text-left">
                <DialogTitle className="font-display text-xl">{c.nome}</DialogTitle>
                <DialogDescription>{idade(c.nascimento)} anos · nasceu em {fmtData(c.nascimento)} · {salaPorIdade(idade(c.nascimento))}</DialogDescription>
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
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{presencas} {presencas === 1 ? "presença" : "presenças"}</span>
            </div>
            <AlertaAlergia crianca={c} />
            {c.observacoes && (
              <div className="rounded-2xl bg-warm p-3 text-sm">
                <div className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cuidados</div>
                {c.observacoes}
              </div>
            )}
            <ResponsaveisDaFicha crianca={c} />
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
