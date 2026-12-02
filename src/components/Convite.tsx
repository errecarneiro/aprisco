import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, Copy, Loader2, MessageCircle, Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useIgrejaAtual } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { ROTULO_PAPEL, type PapelIgreja, type ResultadoConvite } from "@/lib/types"
import { Campo } from "@/components/janelas/Janelas"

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

type Inicial = { nome?: string; email?: string; telefone?: string; papel?: PapelIgreja }

/** Janela para dar acesso a alguém e mandar o link de convite */
export function JanelaConvite({ aberta, setAberta, inicial, papeis }: { aberta: boolean; setAberta: (v: boolean) => void; inicial?: Inicial; papeis: PapelIgreja[] }) {
  const convidar = useApp((s) => s.convidar)
  const igreja = useIgrejaAtual()
  const [papel, setPapel] = useState<PapelIgreja>(inicial?.papel ?? papeis[papeis.length - 1])
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<(ResultadoConvite & { nome: string; telefone: string }) | null>(null)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (aberta) { setResultado(null); setCopiado(false); setPapel(inicial?.papel ?? papeis[papeis.length - 1]) }
  }, [aberta, inicial?.papel, papeis])

  const primeiro = resultado?.nome.split(" ")[0] || ""
  const mensagem = resultado
    ? resultado.link
      ? `Olá, ${primeiro}! Você recebeu acesso ao Aprisco da ${igreja?.nome ?? "igreja"} como ${ROTULO_PAPEL[papel]}. Toque no link para criar sua senha e entrar: ${resultado.link}`
      : `Olá, ${primeiro}! Seu acesso ao Aprisco da ${igreja?.nome ?? "igreja"} foi liberado como ${ROTULO_PAPEL[papel]}. É só entrar com o seu e-mail e senha em ${window.location.origin}`
    : ""

  return (
    <Dialog open={aberta} onOpenChange={setAberta}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <AnimatePresence mode="wait" initial={false}>
          {!resultado ? (
            <motion.div key="form" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">Dar acesso</DialogTitle>
                <DialogDescription>Você gera um link e manda pelo WhatsApp. A pessoa cria a própria senha.</DialogDescription>
              </DialogHeader>
              <form
                className="grid gap-4"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  const nome = String(f.get("cv-nome") ?? "").trim()
                  const email = String(f.get("cv-email") ?? "").trim()
                  const telefone = String(f.get("cv-telefone") ?? "").trim()
                  setEnviando(true)
                  try {
                    const r = await convidar({ nome, email, papel })
                    setResultado({ ...r, nome, telefone })
                  } catch (err) {
                    toast.error(mensagemErro(err))
                  } finally {
                    setEnviando(false)
                  }
                }}
              >
                <Campo id="cv-nome" rotulo="Nome" defaultValue={inicial?.nome} required />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo id="cv-email" rotulo="E-mail" type="email" defaultValue={inicial?.email ?? ""} required />
                  <Campo id="cv-telefone" rotulo="WhatsApp" inputMode="tel" defaultValue={inicial?.telefone} placeholder="(11) 90000-0000" />
                </div>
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
                <DialogTitle className="font-display text-xl">{resultado.link ? "Convite pronto" : "Acesso liberado"}</DialogTitle>
                <DialogDescription>
                  {resultado.link
                    ? `Mande o link para ${primeiro}. Ele vale por tempo limitado; se expirar, gere outro aqui.`
                    : `${primeiro} já tem conta no Aprisco. O acesso a esta igreja já está liberado; é só avisar.`}
                </DialogDescription>
              </DialogHeader>
              <motion.div initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={mola} className="rounded-2xl bg-warm p-4 text-sm leading-relaxed">{mensagem}</motion.div>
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
