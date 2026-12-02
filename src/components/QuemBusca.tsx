import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Camera, Check, Loader2, MessageCircle, PhoneOff, Send, ShieldCheck, Trash2, UserPlus, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useApp, useJanelas } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { primeiroNome } from "@/lib/format"
import { fmtTelefone, mascararTelefone, telBr } from "@/lib/contato"
import type { Crianca, Responsavel } from "@/lib/types"
import { Foto, TrocarFoto } from "@/components/comum"
import { JanelaConvite } from "@/components/Convite"

export const PARENTESCOS = ["Mãe", "Pai", "Avó", "Avô", "Tia", "Tio", "Madrinha", "Padrinho", "Irmã(o)", "Outro"]

/** O que se preenche para alguém que busca a criança */
export type DadosQuemBusca = {
  /** pessoa já cadastrada na igreja (ex.: a mãe do irmão); null = pessoa nova */
  pessoaId: string | null
  nome: string
  parentesco: string
  telefone: string
  email: string
  /** mandar o acesso ao app pelo WhatsApp depois de salvar */
  acesso: boolean
}
export const QUEM_BUSCA_VAZIO: DadosQuemBusca = { pessoaId: null, nome: "", parentesco: "Mãe", telefone: "", email: "", acesso: true }

/** Uma linha por pessoa da igreja (a mesma mãe aparece em todos os filhos, aqui só uma vez) */
type PessoaDaIgreja = { id: string; nome: string; telefone: string; foto: string | null | undefined; usuarioId: string | null | undefined; criancas: string[] }

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

export function usePessoasDaIgreja(): PessoaDaIgreja[] {
  const criancas = useApp((s) => s.criancas)
  return useMemo(() => {
    const m = new Map<string, PessoaDaIgreja>()
    for (const c of criancas)
      for (const r of c.responsaveis) {
        if (!r.pessoaId) continue
        const p = m.get(r.pessoaId) ?? { id: r.pessoaId, nome: r.nome, telefone: r.telefone, foto: r.foto, usuarioId: r.usuarioId, criancas: [] }
        p.criancas.push(primeiroNome(c.nome))
        m.set(r.pessoaId, p)
      }
    return [...m.values()]
  }, [criancas])
}

/**
 * Campos de quem busca a criança. Enquanto a pessoa digita o nome ou o número, mostra quem já está
 * cadastrado na igreja (o avô que já busca o irmão), para não cadastrar a mesma pessoa duas vezes.
 */
export function CamposQuemBusca({ valor, setValor, excluir = [], titulo }: {
  valor: DadosQuemBusca
  setValor: (v: DadosQuemBusca) => void
  /** pessoas que já estão nesta criança */
  excluir?: string[]
  titulo?: string
}) {
  const pessoas = usePessoasDaIgreja()
  const escolhida = valor.pessoaId ? pessoas.find((p) => p.id === valor.pessoaId) : undefined
  const sugestoes = useMemo(() => {
    if (valor.pessoaId) return []
    const nome = semAcento(valor.nome.trim())
    const tel = valor.telefone.replace(/\D/g, "")
    if (nome.length < 3 && tel.length < 4) return []
    return pessoas
      .filter((p) => !excluir.includes(p.id))
      .filter((p) => (nome.length >= 3 && semAcento(p.nome).includes(nome)) || (tel.length >= 4 && p.telefone.includes(tel)))
      .slice(0, 3)
  }, [pessoas, valor.nome, valor.telefone, valor.pessoaId, excluir])
  const telValido = !!telBr(valor.telefone)
  const mudar = (x: Partial<DadosQuemBusca>) => setValor({ ...valor, ...x })

  return (
    <div className="grid gap-4">
      {titulo && <div className="text-sm font-semibold">{titulo}</div>}

      <div className="grid gap-1.5">
        <Label>Parentesco</Label>
        <div className="flex flex-wrap gap-1.5" role="radiogroup">
          {PARENTESCOS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={valor.parentesco === p}
              onClick={() => mudar({ parentesco: p })}
              className={cn(
                "h-9 rounded-full border px-3.5 text-sm font-medium transition-colors",
                valor.parentesco === p ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/40",
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {escolhida ? (
          <motion.div key="escolhida" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={mola} className="flex items-center gap-3 rounded-2xl border-2 border-primary/40 bg-background p-3">
            <Foto caminho={escolhida.foto} nome={escolhida.nome} cor="#64748b" className="size-16 rounded-2xl text-lg" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-semibold">{escolhida.nome}</div>
              <div className="truncate text-sm text-muted-foreground">Já busca {escolhida.criancas.join(", ")}</div>
              {escolhida.telefone && <div className="text-sm text-muted-foreground">{fmtTelefone(escolhida.telefone)}</div>}
            </div>
            <Button type="button" size="icon" variant="ghost" className="size-10 shrink-0 rounded-xl" aria-label="Não é esta pessoa" onClick={() => mudar({ pessoaId: null })}><X /></Button>
          </motion.div>
        ) : (
          <motion.div key="nova" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="qb-nome">Nome</Label>
              <Input id="qb-nome" value={valor.nome} onChange={(e) => mudar({ nome: e.target.value })} required minLength={2} autoComplete="off" placeholder="Nome de quem busca" className="h-11 rounded-xl bg-background text-base" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="qb-tel">WhatsApp</Label>
              <Input id="qb-tel" inputMode="tel" value={valor.telefone} onChange={(e) => mudar({ telefone: mascararTelefone(e.target.value) })} placeholder="(11) 90000-0000" className="h-11 rounded-xl bg-background text-base" />
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <PhoneOff className="mt-px size-3.5 shrink-0" /> Não tem celular (um avô, por exemplo)? Deixe vazio: o nome e a foto bastam para a equipe conferir na saída.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* já cadastrado na igreja? um toque e liga a mesma pessoa */}
      <AnimatePresence>
        {sugestoes.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid gap-2 overflow-hidden">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Já cadastrado na igreja?</div>
            {sugestoes.map((p) => (
              <button key={p.id} type="button" onClick={() => mudar({ pessoaId: p.id, nome: p.nome, telefone: p.telefone ? mascararTelefone(p.telefone) : "" })} className="flex items-center gap-3 rounded-2xl border bg-background p-2.5 text-left transition-colors hover:border-primary/50">
                <Foto caminho={p.foto} nome={p.nome} cor="#64748b" className="size-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.nome}</div>
                  <div className="truncate text-xs text-muted-foreground">Busca {p.criancas.join(", ")}{p.telefone ? ` · ${fmtTelefone(p.telefone)}` : ""}</div>
                </div>
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">É esta</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* acesso ao app: só faz sentido com WhatsApp e para quem ainda não usa */}
      {(escolhida ? !escolhida.usuarioId && !!escolhida.telefone : telValido) && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-background p-3">
          <input type="checkbox" checked={valor.acesso} onChange={(e) => mudar({ acesso: e.target.checked })} className="mt-0.5 size-5 accent-[var(--primary)]" />
          <span className="text-sm">
            <span className="block font-semibold">Mandar acesso ao app pelo WhatsApp</span>
            <span className="text-muted-foreground">A pessoa vê o código de retirada, o QR da família e as fotos no próprio celular.</span>
          </span>
        </label>
      )}
      {escolhida?.usuarioId && (
        <p className="flex items-center gap-1.5 text-sm font-medium text-success"><ShieldCheck className="size-4" /> {primeiroNome(escolhida.nome)} já usa o app.</p>
      )}
    </div>
  )
}

/** Converte o que foi preenchido para salvar */
export function paraResponsavel(v: DadosQuemBusca): Responsavel {
  return { pessoaId: v.pessoaId ?? undefined, nome: v.nome.trim(), parentesco: v.parentesco, telefone: v.telefone, email: v.email.trim() || null }
}

/** Quem pode buscar a criança, na ficha: fotos grandes para a equipe reconhecer, acesso e remoção */
export function ResponsaveisDaFicha({ crianca }: { crianca: Crianca }) {
  const addResponsavel = useApp((s) => s.addResponsavel)
  const removerResponsavel = useApp((s) => s.removerResponsavel)
  const pessoas = usePessoasDaIgreja()
  const conviteAoAbrir = useJanelas((s) => s.conviteAoAbrir)
  const setConviteAoAbrir = useJanelas((s) => s.setConviteAoAbrir)
  const [adicionando, setAdicionando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [dados, setDados] = useState<DadosQuemBusca>(QUEM_BUSCA_VAZIO)
  const [remover, setRemover] = useState<string | null>(null)
  const [convite, setConvite] = useState<{ aberta: boolean; r?: Pick<Responsavel, "nome" | "telefone" | "email"> }>({ aberta: false })

  // a criança acabou de ser cadastrada com "mandar acesso": já abre o convite pronto
  useEffect(() => {
    if (conviteAoAbrir?.criancaId !== crianca.id) return
    setConvite({ aberta: true, r: conviteAoAbrir.responsavel })
    setConviteAoAbrir(null)
  }, [conviteAoAbrir, crianca.id, setConviteAoAbrir])

  const salvar = async () => {
    setSalvando(true)
    try {
      await addResponsavel(crianca.id, paraResponsavel(dados))
      const p = dados.pessoaId ? pessoas.find((x) => x.id === dados.pessoaId) : undefined
      const podeConvidar = p ? !p.usuarioId && !!p.telefone : !!telBr(dados.telefone)
      toast.success(`${primeiroNome(dados.nome)} pode buscar ${primeiroNome(crianca.nome)}.`)
      if (dados.acesso && podeConvidar) setConvite({ aberta: true, r: { nome: dados.nome, telefone: p?.telefone ?? dados.telefone, email: dados.email || null } })
      setAdicionando(false)
      setDados(QUEM_BUSCA_VAZIO)
    } catch (err) {
      toast.error(mensagemErro(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quem pode buscar · {crianca.responsaveis.length}</div>
        {!adicionando && (
          <Button size="sm" variant="ghost" className="h-9 rounded-xl" onClick={() => { setDados(QUEM_BUSCA_VAZIO); setAdicionando(true) }}><UserPlus /> Adicionar</Button>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {crianca.responsaveis.map((r) => {
            const outros = pessoas.find((p) => p.id === r.pessoaId)?.criancas.filter((n) => n !== primeiroNome(crianca.nome)) ?? []
            return (
              <motion.li key={r.id ?? r.nome} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} transition={mola} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                {r.pessoaId ? (
                  <TrocarFoto tipo="p" id={r.pessoaId}><Foto caminho={r.foto} nome={r.nome} cor="#64748b" className="size-16 rounded-2xl text-lg" /></TrocarFoto>
                ) : (
                  <Foto nome={r.nome} cor="#64748b" className="size-16 rounded-2xl text-lg" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-semibold">{r.nome}</div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
                    <span className="rounded-md bg-muted px-1.5 text-xs font-semibold">{r.parentesco}</span>
                    {r.telefone ? <span className="select-all font-mono text-xs">{fmtTelefone(r.telefone)}</span> : <span className="text-xs">Sem celular</span>}
                  </div>
                  {outros.length > 0 && <div className="truncate text-xs text-muted-foreground">Também busca {outros.join(", ")}</div>}
                  {!r.foto && r.pessoaId && <div className="flex items-center gap-1 text-xs font-medium text-primary"><Camera className="size-3" /> Toque na foto para tirar a dele(a)</div>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {r.usuarioId ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2.5 py-1 text-xs font-semibold text-success"><ShieldCheck className="size-3.5" /> Usa o app</span>
                  ) : r.telefone ? (
                    <Button size="sm" variant="outline" className="h-9 rounded-xl" onClick={() => setConvite({ aberta: true, r })}><Send /> Dar acesso</Button>
                  ) : null}
                  <AnimatePresence mode="wait" initial={false}>
                    {remover === r.id ? (
                      <motion.div key="conf" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex gap-1">
                        <Button size="sm" variant="destructive" className="h-8 rounded-xl" onClick={async () => {
                          try {
                            await removerResponsavel(crianca.id, r.id!)
                            toast.success(`${primeiroNome(r.nome)} não busca mais ${primeiroNome(crianca.nome)}.`)
                          } catch (err) {
                            toast.error(mensagemErro(err))
                          } finally {
                            setRemover(null)
                          }
                        }}>Tirar</Button>
                        <Button size="sm" variant="ghost" className="h-8 rounded-xl" onClick={() => setRemover(null)}>Não</Button>
                      </motion.div>
                    ) : (
                      <motion.div key="lixo" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <Button size="icon" variant="ghost" className="size-8 rounded-xl text-muted-foreground hover:text-destructive" aria-label={`Tirar ${r.nome} da lista`} onClick={() => setRemover(r.id ?? null)}><Trash2 className="size-4" /></Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
        {crianca.responsaveis.length === 0 && !adicionando && (
          <li className="rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground">Ninguém cadastrado para buscar. Toque em Adicionar.</li>
        )}
      </ul>

      <AnimatePresence>
        {adicionando && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2 grid gap-4 overflow-hidden rounded-2xl bg-warm/60 p-3"
            onSubmit={(e) => { e.preventDefault(); void salvar() }}
          >
            <CamposQuemBusca valor={dados} setValor={setDados} excluir={crianca.responsaveis.map((r) => r.pessoaId ?? "")} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" className="h-11 rounded-xl" onClick={() => setAdicionando(false)}>Cancelar</Button>
              <Button type="submit" disabled={salvando || (!dados.pessoaId && dados.nome.trim().length < 2)} className="h-11 rounded-xl">
                {salvando ? <Loader2 className="animate-spin" /> : dados.acesso && (dados.pessoaId || telBr(dados.telefone)) ? <MessageCircle /> : <Check />}
                {dados.acesso && (dados.pessoaId || telBr(dados.telefone)) ? "Salvar e mandar acesso" : "Salvar"}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <JanelaConvite
        aberta={convite.aberta}
        setAberta={(v) => setConvite((c) => ({ ...c, aberta: v }))}
        inicial={{ nome: convite.r?.nome, email: convite.r?.email ?? "", telefone: convite.r?.telefone, papel: "responsavel" }}
        papeis={["responsavel"]}
        gerarJa
      />
    </div>
  )
}
