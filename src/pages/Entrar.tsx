import { useState, type FormEvent } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Loader2, MailCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mensagemErro, supabase } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"

type Modo = "entrar" | "criar" | "esqueci"

export default function Entrar() {
  const [modo, setModo] = useState<Modo>("entrar")
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get("email") ?? "").trim()
    const senha = String(f.get("senha") ?? "")
    const nome = String(f.get("nome") ?? "").trim()
    setErro("")
    setAviso("")
    setEnviando(true)
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      } else if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { data: { nome }, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        if (!data.session) setAviso(`Enviamos um link de confirmação para ${email}. Abra o e-mail, confirme e depois entre aqui.`)
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        if (error) throw error
        setAviso(`Se existir uma conta com ${email}, você vai receber um link para criar uma nova senha.`)
      }
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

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
          <h1 className="text-3xl font-extrabold">Aprisco</h1>
          <p className="mt-1 text-muted-foreground">Igreja Batista Esperança</p>
        </div>

        <div className="rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5">
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-muted p-1">
            {(["entrar", "criar"] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setModo(m); setErro(""); setAviso("") }} className={cn("relative rounded-xl py-2 text-sm font-semibold", modo === m || (modo === "esqueci" && m === "entrar") ? "text-foreground" : "text-muted-foreground")}>
                {(modo === m || (modo === "esqueci" && m === "entrar")) && <motion.span layoutId="modo-login" transition={mola} className="absolute inset-0 rounded-xl bg-card shadow-sm" />}
                <span className="relative">{m === "entrar" ? "Entrar" : "Criar conta"}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {aviso ? (
              <motion.div key="aviso" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-4 text-center">
                <div className="grid size-14 place-items-center rounded-2xl bg-success/12 text-success"><MailCheck className="size-7" /></div>
                <p className="text-sm">{aviso}</p>
                <Button variant="outline" className="rounded-xl" onClick={() => { setAviso(""); setModo("entrar") }}>Voltar para entrar</Button>
              </motion.div>
            ) : (
              <motion.form key={modo} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} onSubmit={enviar} className="grid gap-4">
                {modo === "criar" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="nome">Seu nome</Label>
                    <Input id="nome" name="nome" required autoComplete="name" className="h-11 rounded-xl" />
                  </div>
                )}
                <div className="grid gap-1.5">
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" name="email" type="email" required autoComplete="email" className="h-11 rounded-xl" />
                </div>
                {modo !== "esqueci" && (
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="senha">Senha</Label>
                      {modo === "entrar" && (
                        <button type="button" onClick={() => { setModo("esqueci"); setErro("") }} className="text-xs font-medium text-primary hover:underline">Esqueci a senha</button>
                      )}
                    </div>
                    <Input id="senha" name="senha" type="password" required minLength={6} autoComplete={modo === "criar" ? "new-password" : "current-password"} className="h-11 rounded-xl" />
                  </div>
                )}
                {modo === "esqueci" && <p className="text-sm text-muted-foreground">Digite seu e-mail e enviaremos um link para criar uma nova senha.</p>}

                <AnimatePresence>
                  {erro && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {erro}
                    </motion.p>
                  )}
                </AnimatePresence>

                <Button type="submit" size="lg" disabled={enviando} className="h-12 rounded-2xl text-base shadow-md shadow-primary/25">
                  {enviando && <Loader2 className="animate-spin" />}
                  {modo === "entrar" ? "Entrar" : modo === "criar" ? "Criar minha conta" : "Enviar link"}
                </Button>
                {modo === "esqueci" && (
                  <button type="button" onClick={() => setModo("entrar")} className="text-sm font-medium text-muted-foreground hover:text-foreground">Voltar</button>
                )}
              </motion.form>
            )}
          </AnimatePresence>
        </div>
        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          Pais e responsáveis: crie sua conta com o mesmo e-mail que você informou à equipe do ministério infantil.
        </p>
      </motion.div>
    </div>
  )
}
