import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useApp } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { contatoDe, ehContaWhatsapp, mascararTelefone, telBr } from "@/lib/contato"
import { CapturaRosto } from "@/components/CapturaRosto"

/** Nome, WhatsApp, e-mail e foto da própria pessoa */
export function JanelaMeuPerfil({ aberta, setAberta }: { aberta: boolean; setAberta: (v: boolean) => void }) {
  const { perfil, sessao, fotos, salvarMeuPerfil } = useApp()
  const [nome, setNome] = useState("")
  const [telefone, setTelefone] = useState("")
  const [email, setEmail] = useState("")
  const [foto, setFoto] = useState<Blob | null>(null)
  const [salvando, setSalvando] = useState(false)
  const pelaWhatsapp = ehContaWhatsapp(sessao?.user.email)

  useEffect(() => {
    if (!aberta) return
    setNome(perfil?.nome ?? "")
    setTelefone(perfil?.telefone ? mascararTelefone(perfil.telefone) : "")
    setEmail(perfil?.email_contato ?? "")
    setFoto(null)
  }, [aberta]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Dialog open={aberta} onOpenChange={setAberta}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Meu perfil</DialogTitle>
          <DialogDescription>A foto ajuda a equipe a reconhecer você, por exemplo na hora de buscar as crianças.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (nome.trim().length < 2) return void toast.error("Escreva o seu nome.")
            if (!pelaWhatsapp && telefone.trim() && !telBr(telefone)) return void toast.error("WhatsApp incompleto. Use DDD + número.")
            setSalvando(true)
            try {
              await salvarMeuPerfil({ nome: nome.trim(), telefone, email: email.trim(), foto })
              toast.success("Perfil atualizado")
              setAberta(false)
            } catch (err) {
              toast.error(mensagemErro(err))
            } finally {
              setSalvando(false)
            }
          }}
        >
          <CapturaRosto key={String(aberta)} fotoAtual={perfil?.foto ? fotos[perfil.foto] : null} aoEscolher={setFoto} />
          <div className="grid gap-1.5">
            <Label htmlFor="mp-nome">Nome</Label>
            <Input id="mp-nome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" className="h-10 rounded-xl" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="mp-tel">WhatsApp</Label>
              {pelaWhatsapp ? (
                <Input id="mp-tel" value={contatoDe(sessao?.user.email)} disabled className="h-10 rounded-xl" title="É o seu login" />
              ) : (
                <Input id="mp-tel" inputMode="tel" value={telefone} onChange={(e) => setTelefone(mascararTelefone(e.target.value))} placeholder="(11) 90000-0000" className="h-10 rounded-xl" />
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="mp-email">E-mail</Label>
              {pelaWhatsapp ? (
                <Input id="mp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="opcional" className="h-10 rounded-xl" />
              ) : (
                <Input id="mp-email" value={sessao?.user.email ?? ""} disabled className="h-10 rounded-xl" title="É o seu login" />
              )}
            </div>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">Você entra com {pelaWhatsapp ? "o seu WhatsApp" : "o seu e-mail"}; esse não muda por aqui.</p>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAberta(false)}>Cancelar</Button>
            <Button type="submit" disabled={salvando} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
