import { useState, type FormEvent, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Building2, ChevronRight, KeyRound, Loader2, LogOut, MailCheck, Plus, ShieldQuestion } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mensagemErro, supabase } from "@/lib/supabase"
import { useApp } from "@/lib/store"
import { mola } from "@/lib/motion"
import { ROTULO_PAPEL } from "@/lib/types"
import { NovaIgreja } from "@/pages/Igrejas"

/** Moldura das telas de acesso (login, senha, escolha de igreja) */
function TelaAcesso({ titulo, subtitulo, children, rodape }: { titulo: string; subtitulo?: string; children: ReactNode; rodape?: ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-clip px-4 py-10">
      <motion.div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-primary/15 blur-3xl" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 9, repeat: Infinity }} />
      <motion.div aria-hidden className="pointer-events-none absolute -bottom-32 -right-16 size-96 rounded-full bg-sun/25 blur-3xl" animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 11, repeat: Infinity }} />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={mola} className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <motion.div initial={{ scale: 0.5, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...mola, delay: 0.1 }} className="mb-4 grid size-16 place-items-center rounded-3xl bg-primary text-primary-foreground shadow-xl shadow-primary/30">
            <svg viewBox="0 0 32 32" className="size-9" aria-hidden>
              <path d="M7 24V14.5L16 8l9 6.5V24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
              <path d="M12.5 24v-5h7v5" fill="none" stroke="var(--sun)" strokeWidth="2.6" strokeLinejoin="round" />
            </svg>
          </motion.div>
          <h1 className="text-3xl font-extrabold">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-muted-foreground">{subtitulo}</p>}
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5">{children}</div>
        {rodape && <div className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">{rodape}</div>}
      </motion.div>
    </div>
  )
}

function Erro({ texto }: { texto: string }) {
  return (
    <AnimatePresence>
      {texto && (
        <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {texto}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

/* ---------------- Entrar ---------------- */
export default function Entrar() {
  const [esqueci, setEsqueci] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get("email") ?? "").trim()
    const senha = String(f.get("senha") ?? "")
    setErro("")
    setEnviando(true)
    try {
      if (!esqueci) {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        if (error) throw error
        setAviso(`Se ${email} tiver acesso, vai chegar um link para criar uma nova senha.`)
      }
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <TelaAcesso titulo="Aprisco" subtitulo="Gestão do ministério infantil" rodape="Ainda não tem acesso? Peça à administração da sua igreja. Ela envia um convite para o seu WhatsApp.">
      <AnimatePresence mode="wait">
        {aviso ? (
          <motion.div key="aviso" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-2 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-success/12 text-success"><MailCheck className="size-7" /></div>
            <p className="text-sm">{aviso}</p>
            <Button variant="outline" className="rounded-xl" onClick={() => { setAviso(""); setEsqueci(false) }}>Voltar para entrar</Button>
          </motion.div>
        ) : (
          <motion.form key={esqueci ? "esqueci" : "entrar"} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} onSubmit={enviar} className="grid gap-4">
            <h2 className="text-lg font-bold">{esqueci ? "Criar nova senha" : "Entrar"}</h2>
            <div className="grid gap-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" name="email" type="email" required autoComplete="email" className="h-11 rounded-xl" />
            </div>
            {!esqueci ? (
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="senha">Senha</Label>
                  <button type="button" onClick={() => { setEsqueci(true); setErro("") }} className="text-xs font-medium text-primary hover:underline">Esqueci a senha</button>
                </div>
                <Input id="senha" name="senha" type="password" required autoComplete="current-password" className="h-11 rounded-xl" />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Digite seu e-mail e enviaremos um link para você criar uma nova senha.</p>
            )}
            <Erro texto={erro} />
            <Button type="submit" size="lg" disabled={enviando} className="h-12 rounded-2xl text-base shadow-md shadow-primary/25">
              {enviando && <Loader2 className="animate-spin" />}
              {esqueci ? "Enviar link" : "Entrar"}
            </Button>
            {esqueci && <button type="button" onClick={() => setEsqueci(false)} className="text-sm font-medium text-muted-foreground hover:text-foreground">Voltar</button>}
          </motion.form>
        )}
      </AnimatePresence>
    </TelaAcesso>
  )
}

/* ---------------- Definir senha (convite ou recuperação) ---------------- */
export function DefinirSenha() {
  const { perfil, sessao, salvarSenha, sair } = useApp()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")
  const nome = perfil?.nome?.split(" ")[0]

  return (
    <TelaAcesso titulo={nome ? `Olá, ${nome}!` : "Bem-vindo!"} subtitulo="Crie sua senha para entrar no Aprisco">
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const senha = String(f.get("senha"))
          if (senha !== String(f.get("confirmar"))) return setErro("As duas senhas não são iguais.")
          setErro("")
          setEnviando(true)
          try {
            await salvarSenha(senha)
            toast.success("Senha criada. Bem-vindo!")
          } catch (err) {
            setErro(mensagemErro(err))
          } finally {
            setEnviando(false)
          }
        }}
      >
        <div className="flex items-center gap-3 rounded-2xl bg-warm p-3 text-sm">
          <KeyRound className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 truncate">{sessao?.user.email}</span>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="senha">Nova senha</Label>
          <Input id="senha" name="senha" type="password" required minLength={6} autoComplete="new-password" className="h-11 rounded-xl" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="confirmar">Repita a senha</Label>
          <Input id="confirmar" name="confirmar" type="password" required minLength={6} autoComplete="new-password" className="h-11 rounded-xl" />
        </div>
        <Erro texto={erro} />
        <Button type="submit" size="lg" disabled={enviando} className="h-12 rounded-2xl text-base">
          {enviando && <Loader2 className="animate-spin" />} Salvar senha e entrar
        </Button>
        <button type="button" onClick={() => void sair()} className="text-sm font-medium text-muted-foreground hover:text-foreground">Não sou eu</button>
      </form>
    </TelaAcesso>
  )
}

/* ---------------- Sem acesso ---------------- */
export function SemAcesso() {
  const { sessao, sair } = useApp()
  return (
    <TelaAcesso titulo="Quase lá" subtitulo={sessao?.user.email ?? ""}>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-warm text-muted-foreground"><ShieldQuestion className="size-7" /></div>
        <p className="text-sm">Sua conta ainda não está ligada a nenhuma igreja. Peça à administração da sua igreja para liberar o seu acesso com este e-mail.</p>
        <Button variant="outline" className="rounded-xl" onClick={() => void sair()}><LogOut /> Sair</Button>
      </div>
    </TelaAcesso>
  )
}

/* ---------------- Escolher igreja ---------------- */
export function EscolherIgreja() {
  const { igrejas, vinculos, perfil, escolherIgreja, sair } = useApp()
  const [nova, setNova] = useState(false)
  const papelDe = (id: string) => (perfil?.desenvolvedor ? "desenvolvedor" : vinculos.find((v) => v.igreja_id === id)?.papel)

  return (
    <TelaAcesso titulo="Escolha a igreja" subtitulo={`Olá, ${perfil?.nome?.split(" ")[0] ?? ""}! Em qual igreja vamos trabalhar?`}>
      <div className="flex flex-col gap-2">
        {igrejas.map((i, n) => {
          const p = papelDe(i.id)
          return (
            <motion.button
              key={i.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { ...mola, delay: n * 0.05 } }}
              whileTap={{ scale: 0.98 }}
              onClick={() => void escolherIgreja(i.id)}
              className="group flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent"
            >
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Building2 className="size-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{i.nome}</div>
                <div className="truncate text-xs text-muted-foreground">{[i.cidade, p && ROTULO_PAPEL[p]].filter(Boolean).join(" · ")}</div>
              </div>
              <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </motion.button>
          )
        })}
        {perfil?.desenvolvedor && (
          <Button variant="outline" className="mt-2 rounded-xl" onClick={() => setNova(true)}><Plus /> Nova igreja</Button>
        )}
        <button type="button" onClick={() => void sair()} className="mt-2 text-sm font-medium text-muted-foreground hover:text-foreground">Sair</button>
      </div>
      {perfil?.desenvolvedor && <NovaIgreja aberta={nova} setAberta={setNova} />}
    </TelaAcesso>
  )
}
