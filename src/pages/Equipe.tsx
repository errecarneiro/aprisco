import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Clock, KeyRound, Link2, MessageCircle, RotateCcwKey, ShieldCheck, Trash2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useIgrejaAtual } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { useLeve } from "@/lib/desempenho"
import { cn } from "@/lib/utils"
import { ROTULO_PAPEL, type Membro, type PapelIgreja } from "@/lib/types"
import { CabecalhoPagina, Foto } from "@/components/comum"
import { contatoDe, ehContaWhatsapp, telDoEmail } from "@/lib/contato"
import { DESCRICAO_PAPEL, JanelaConvite } from "@/components/Convite"

const ORDEM: PapelIgreja[] = ["admin", "equipe", "responsavel"]
const COR: Record<PapelIgreja, string> = {
  admin: "bg-primary/12 text-primary",
  equipe: "bg-sun/25 text-sun-foreground dark:text-sun",
  responsavel: "bg-success/12 text-success",
}

export default function Acessos() {
  const { membros, sessao, mudarPapel, removerAcesso } = useApp()
  const igreja = useIgrejaAtual()
  const [convite, setConvite] = useState<{ aberta: boolean; inicial?: { nome?: string; email?: string; telefone?: string; papel?: PapelIgreja; novaSenha?: boolean } }>({ aberta: false })
  const [filtro, setFiltro] = useState<PapelIgreja | "todos">("todos")
  const [confirmarRemocao, setConfirmarRemocao] = useState<string | null>(null)
  const leve = useLeve()

  const lista = useMemo(
    () => membros.filter((m) => filtro === "todos" || m.papel === filtro).sort((a, b) => ORDEM.indexOf(a.papel) - ORDEM.indexOf(b.papel) || (a.nome || contatoDe(a.email)).localeCompare(b.nome || contatoDe(b.email))),
    [membros, filtro],
  )

  const alterar = async (m: Membro, papel: PapelIgreja) => {
    try {
      await mudarPapel(m.id, papel)
      toast.success(`${m.nome || contatoDe(m.email)} agora é ${ROTULO_PAPEL[papel]}`)
    } catch (e) {
      toast.error(mensagemErro(e))
    }
  }

  // lista longa ou celular simples: sem reorganização animada (pesa muito)
  const animarLista = !leve && lista.length <= 40
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={<KeyRound />}
        titulo="Acessos"
        descricao={`Quem pode entrar no Aprisco da ${igreja?.nome ?? "igreja"} e o que cada um pode fazer.`}
        acoes={<Button onClick={() => setConvite({ aberta: true })} className="h-11 rounded-2xl px-5 shadow-md shadow-primary/25"><UserPlus /> Dar acesso</Button>}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ORDEM.map((p) => (
          <button key={p} onClick={() => setFiltro(filtro === p ? "todos" : p)} className={cn("rounded-3xl border bg-card p-4 text-left transition-colors", filtro === p && "border-primary ring-2 ring-primary/15")}>
            <div className="flex items-center justify-between">
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", COR[p])}>{ROTULO_PAPEL[p]}</span>
              <span className="font-display text-2xl font-extrabold tabular">{membros.filter((m) => m.papel === p).length}</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{DESCRICAO_PAPEL[p]}</p>
          </button>
        ))}
      </div>

      <section className="rounded-3xl border bg-card p-3 shadow-sm md:p-4">
        <ul className="flex flex-col">
          <AnimatePresence initial={true} mode="popLayout">
            {lista.map((m, i) => {
              const voce = m.usuario_id === sessao?.user.id
              const ativo = !!m.usuario_id
              return (
                <motion.li
                  layout={animarLista}
                  key={m.id}
                  initial={animarLista ? { opacity: 0, y: 8 } : false}
                  animate={{ opacity: 1, y: 0, transition: { ...mola, delay: Math.min(i * 0.03, 0.3) } }}
                  exit={{ opacity: 0, x: 30 }}
                  className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-3 hover:bg-muted/50"
                >
                  <Foto caminho={m.foto} nome={m.nome || contatoDe(m.email)} className="size-11 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{m.nome || contatoDe(m.email)} {voce && <span className="text-xs font-normal text-muted-foreground">(você)</span>}</div>
                    <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                      <span className="inline-flex min-w-0 items-center gap-1 truncate">{ehContaWhatsapp(m.email) && <MessageCircle className="size-3.5 shrink-0 text-[#1fa855]" aria-label="Entra pelo WhatsApp" />}{contatoDe(m.email, m.telefone)}</span>
                      {ativo ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-success"><ShieldCheck className="size-3.5" /> Ativo</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning"><Clock className="size-3.5" /> Convite pendente</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!ativo && (
                      <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setConvite({ aberta: true, inicial: { nome: m.nome, email: m.email, telefone: telDoEmail(m.email) ?? m.telefone ?? undefined, papel: m.papel } })}>
                        <Link2 /> Novo link
                      </Button>
                    )}
                    {ativo && !voce && ehContaWhatsapp(m.email) && (
                      <Button size="sm" variant="ghost" className="rounded-xl text-muted-foreground" title="A pessoa esqueceu a senha" onClick={() => setConvite({ aberta: true, inicial: { nome: m.nome, telefone: telDoEmail(m.email) ?? undefined, papel: m.papel, novaSenha: true } })}>
                        <RotateCcwKey /> Nova senha
                      </Button>
                    )}
                    {voce ? (
                      <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", COR[m.papel])}>{ROTULO_PAPEL[m.papel]}</span>
                    ) : (
                      <Select value={m.papel} onValueChange={(v) => void alterar(m, v as PapelIgreja)}>
                        <SelectTrigger className="h-9 w-[150px] rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>{ORDEM.map((p) => <SelectItem key={p} value={p}>{ROTULO_PAPEL[p]}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                    {!voce &&
                      (confirmarRemocao === m.id ? (
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="rounded-xl"
                            onClick={async () => {
                              try {
                                await removerAcesso(m.id)
                                toast.success("Acesso removido")
                              } catch (e) {
                                toast.error(mensagemErro(e))
                              } finally {
                                setConfirmarRemocao(null)
                              }
                            }}
                          >
                            Remover
                          </Button>
                          <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => setConfirmarRemocao(null)}>Não</Button>
                        </motion.div>
                      ) : (
                        <Button size="icon" variant="ghost" className="size-9 rounded-xl text-muted-foreground hover:text-destructive" aria-label="Remover acesso" onClick={() => setConfirmarRemocao(m.id)}>
                          <Trash2 />
                        </Button>
                      ))}
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
          {lista.length === 0 && (
            <li className="px-2 py-8 text-center text-sm text-muted-foreground">
              {filtro === "todos" ? "Ninguém tem acesso a esta igreja ainda. Toque em Dar acesso para convidar a primeira pessoa." : `Ninguém com o cargo ${ROTULO_PAPEL[filtro]} ainda.`}
            </li>
          )}
        </ul>
      </section>

      <JanelaConvite aberta={convite.aberta} setAberta={(v) => setConvite((c) => ({ ...c, aberta: v }))} inicial={convite.inicial} papeis={ORDEM} />
    </div>
  )
}
