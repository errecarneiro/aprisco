import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, Copy, Loader2, Mail, MessageCircle, Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useIgrejaAtual } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { ROTULO_PAPEL, type PapelIgreja, type ResultadoConvite } from "@/lib/types"
import { Campo } from "@/components/janelas/Janelas"
import { fmtTelefone, mascararTelefone, telBr } from "@/lib/contato"

export const DESCRICAO_PAPEL: Record<PapelIgreja, string> = {
  admin: "Cargo máximo da igreja: acessos, financeiro e tudo mais",
  equipe: "Dia a dia: crianças, check-in, saída e agenda",
  responsavel: "Vê só os próprios filhos e o código de retirada",
}

function linkWhatsApp(telefone: string | undefined, texto: string) {
  const d = (telefone ?? "").replace(/\D/g, "")
  const numero = d.length === 10 || d.length === 11 ? `55${d}` : d.length >= 12 ? d : ""
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

type Inicial = { nome?: string; email?: string; telefone?: string; papel?: PapelIgreja; novaSenha?: boolean }

/** Janela para dar acesso a alguém e mandar o link de convite */
export function JanelaConvite({ aberta, setAberta, inicial, papeis }: { aberta: boolean; setAberta: (v: boolean) => void; inicial?: Inicial; papeis: PapelIgreja[] }) {
  const convidar = useApp((s) => s.convidar)
  const igreja = useIgrejaAtual()
  const [papel, setPapel] = useState<PapelIgreja>(inicial?.papel ?? papeis[papeis.length - 1])
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<(ResultadoConvite & { nome: string; telefone: string }) | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [telefone, setTelefone] = useState("")
  const [email, setEmail] = useState("")
  const [mostrarEmail, setMostrarEmail] = useState(false)

  useEffect(() => {
    if (!aberta) return
    setResultado(null)
    setCopiado(false)
    setPapel(inicial?.papel ?? papeis[papeis.length - 1])
    setTelefone(inicial?.telefone ? mascararTelefone(telBr(inicial.telefone) ?? inicial.telefone) : "")
    setEmail(inicial?.email && !inicial.email.endsWith("@whatsapp.invalid") ? inicial.email : "")
    setMostrarEmail(!!inicial?.email && !inicial.email.endsWith("@whatsapp.invalid"))
    // só ao abrir: "inicial" é um objeto novo a cada render de quem chama
  }, [aberta]) // eslint-disable-line react-hooks/exhaustive-deps

  const primeiro = resultado?.nome.split(" ")[0] || ""
  const comoEntrar = resultado?.login === "whatsapp" ? `o seu número de WhatsApp (${fmtTelefone(resultado.telefone)})` : "o seu e-mail"
  const mensagem = resultado
    ? resultado.status === "nova_senha"
      ? `Olá, ${primeiro}! Aqui está o link para criar uma nova senha no Aprisco da ${igreja?.nome ?? "igreja"}: ${resultado.link}`
      : resultado.link
        ? `Olá, ${primeiro}! Você recebeu acesso ao Aprisco da ${igreja?.nome ?? "igreja"} como ${ROTULO_PAPEL[papel]}. Toque no link para criar sua senha e entrar: ${resultado.link}\n\nDepois, para entrar de novo, use ${comoEntrar} e a sua senha.`
        : `Olá, ${primeiro}! Seu acesso ao Aprisco da ${igreja?.nome ?? "igreja"} foi liberado como ${ROTULO_PAPEL[papel]}. É só entrar com ${comoEntrar} e a sua senha em ${window.location.origin}`
    : ""

  return (
    <Dialog open={aberta} onOpenChange={setAberta}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <AnimatePresence mode="wait" initial={false}>
          {!resultado ? (
            <motion.div key="form" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">{inicial?.novaSenha ? "Nova senha" : "Dar acesso"}</DialogTitle>
                <DialogDescription>{inicial?.novaSenha ? "Gere um link para a pessoa criar uma senha nova e mande pelo WhatsApp." : "Você gera um link e manda pelo WhatsApp. A pessoa cria a própria senha."}</DialogDescription>
              </DialogHeader>
              <form
                className="grid gap-4"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  const nome = String(f.get("cv-nome") ?? "").trim()
                  const mail = email.trim()
                  if (!telefone.trim() && !mail) return void toast.error("Informe o WhatsApp ou o e-mail da pessoa.")
                  if (telefone.trim() && !telBr(telefone)) return void toast.error("WhatsApp incompleto. Use DDD + número.")
                  setEnviando(true)
                  try {
                    const r = await convidar({ nome, email: mail, telefone, papel, novaSenha: inicial?.novaSenha })
                    setResultado({ ...r, nome, telefone })
                  } catch (err) {
                    toast.error(mensagemErro(err))
                  } finally {
                    setEnviando(false)
                  }
                }}
              >
                <Campo id="cv-nome" rotulo="Nome" defaultValue={inicial?.nome} required placeholder="Como a pessoa é chamada" />
                <div className="grid gap-1.5">
                  <Label htmlFor="cv-telefone">WhatsApp</Label>
                  <Input
                    id="cv-telefone"
                    inputMode="tel"
                    autoComplete="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
                    placeholder="(11) 90000-0000"
                    className="h-10 rounded-xl bg-background"
                  />
                  <p className="text-xs text-muted-foreground">A pessoa vai entrar com esse número e uma senha que ela mesma cria.</p>
                </div>
                <AnimatePresence initial={false} mode="wait">
                  {mostrarEmail ? (
                    <motion.div key="email" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid gap-1.5 overflow-hidden">
                      <Label htmlFor="cv-email">E-mail {telefone ? "(opcional)" : ""}</Label>
                      <Input id="cv-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@exemplo.com" className="h-10 rounded-xl bg-background" />
                      <p className="text-xs text-muted-foreground">Com e-mail, a pessoa entra pelo e-mail em vez do número.</p>
                    </motion.div>
                  ) : (
                    <motion.button key="botao" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMostrarEmail(true)} className="flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                      <Mail className="size-4" /> Prefere usar e-mail?
                    </motion.button>
                  )}
                </AnimatePresence>
                <p className="-mt-1 text-xs text-muted-foreground">No primeiro acesso, a pessoa completa os dados que faltarem e tira uma foto do rosto, para a equipe reconhecer.</p>
                {papeis.length > 1 ? (
                  <div className="grid gap-1.5">
                    <Label>Cargo</Label>
                    <Select value={papel} onValueChange={(v) => setPapel(v as PapelIgreja)}>
                      <SelectTrigger className="h-auto min-h-10 w-full rounded-xl py-2"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {papeis.map((p) => (
                          <SelectItem key={p} value={p}>
                            <span className="flex flex-col items-start">
                              <span className="font-medium">{ROTULO_PAPEL[p]}</span>
                              <span className="text-xs text-muted-foreground">{DESCRICAO_PAPEL[p]}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <p className="rounded-xl bg-muted px-3 py-2 text-sm">Cargo: <b>{ROTULO_PAPEL[papel]}</b> · {DESCRICAO_PAPEL[papel]}</p>
                )}
                <DialogFooter className="gap-2">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAberta(false)}>Cancelar</Button>
                  <Button type="submit" disabled={enviando} className="rounded-xl">{enviando ? <Loader2 className="animate-spin" /> : <Send />} Gerar convite</Button>
                </DialogFooter>
              </form>
            </motion.div>
          ) : (
            <motion.div key="ok" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">{resultado.status === "nova_senha" ? "Link de nova senha" : resultado.link ? "Convite pronto" : "Acesso liberado"}</DialogTitle>
                <DialogDescription>
                  {resultado.link
                    ? `Mande o link para ${primeiro}. Ele vale por tempo limitado; se expirar, gere outro aqui.`
                    : `${primeiro} já tem conta no Aprisco. O acesso a esta igreja já está liberado; é só avisar.`}
                </DialogDescription>
              </DialogHeader>
              <motion.div initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={mola} className="whitespace-pre-line break-words rounded-2xl bg-warm p-4 text-sm leading-relaxed">{mensagem}</motion.div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button asChild className="h-11 rounded-xl bg-[#1fa855] text-white hover:bg-[#1a9049]">
                  <a href={linkWhatsApp(resultado.telefone, mensagem)} target="_blank" rel="noreferrer"><MessageCircle /> Enviar no WhatsApp</a>
                </Button>
                <Button
                  variant="outline"
                  className="h-11 rounded-xl"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(mensagem)
                      setCopiado(true)
                      toast.success("Mensagem copiada")
                    } catch {
                      toast.error("Não consegui copiar. Selecione o texto acima e copie.")
                    }
                  }}
                >
                  {copiado ? <Check /> : <Copy />} {copiado ? "Copiado" : "Copiar mensagem"}
                </Button>
              </div>
              <Button variant="ghost" className="rounded-xl" onClick={() => setAberta(false)}>Concluir</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}
