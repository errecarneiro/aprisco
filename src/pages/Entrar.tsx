import { useState, type FormEvent, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Building2, CalendarDays, Check, ChevronRight, HandHeart, KeyRound, Loader2, LogOut, MailCheck, Plus, QrCode, ShieldCheck, ShieldQuestion, Sparkles } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mensagemErro, supabase } from "@/lib/supabase"
import { useApp } from "@/lib/store"
import { mola } from "@/lib/motion"
import { ROTULO_PAPEL } from "@/lib/types"
import { NovaIgreja } from "@/pages/Igrejas"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { BaixarApp } from "@/components/BaixarApp"

/** Moldura das telas de acesso (login, senha, escolha de igreja) */
function CartaoFlutuante({ className, atraso = 0, children }: { className?: string; atraso?: number; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...mola, delay: 0.3 + atraso }}
      className={className}
    >
      <div className="animate-flutuar rounded-2xl bg-white/95 p-3 text-neutral-900 shadow-2xl shadow-black/20 ring-1 ring-black/5" style={{ animationDelay: `${atraso * 2}s` }}>
        {children}
      </div>
    </motion.div>
  )
}

/** Lado esquerdo no computador: o que o Aprisco faz, com cartões animados */
function PainelMarca() {
  return (
    <section className="relative hidden overflow-hidden bg-marca p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div aria-hidden className="pontilhado absolute inset-0 opacity-50" />
      <motion.div aria-hidden className="absolute -right-24 -top-24 size-96 rounded-full bg-sun/35 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 9, repeat: Infinity }} />
      <motion.div aria-hidden className="absolute -bottom-32 -left-20 size-[28rem] rounded-full bg-fuchsia-400/25 blur-3xl" animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 12, repeat: Infinity }} />

      <div className="relative flex items-center gap-3">
        <LogoMarca className="size-11 ring-2 ring-white/30" />
        <span className="font-display text-2xl font-extrabold tracking-tight">Aprisco</span>
      </div>

      <div className="relative">
        <motion.h2 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...mola, delay: 0.1 }} className="max-w-md text-4xl font-extrabold leading-[1.1] xl:text-5xl">
          Cuidar das crianças da igreja, com carinho e segurança.
        </motion.h2>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 0.25 }} className="mt-4 max-w-md text-lg">
          Check-in com código, salas, agenda, financeiro e os pais acompanhando tudo pelo celular.
        </motion.p>

        <div className="relative mt-10 h-56">
          <CartaoFlutuante className="absolute left-0 top-2 w-64" atraso={0}>
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-500 text-white"><Check className="size-5" /></span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">Check-in feito</div>
                <div className="text-xs text-neutral-500">Laura · Juniores · 19:02</div>
              </div>
            </div>
          </CartaoFlutuante>
          <CartaoFlutuante className="absolute left-60 top-20 w-44 xl:left-72" atraso={0.15}>
            <div className="flex items-center gap-3">
              <QRCodeSVG value="APRISCO" size={44} level="L" />
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Retirada</div>
                <div className="font-mono text-xl font-bold tracking-[0.15em]">K7RA</div>
              </div>
            </div>
          </CartaoFlutuante>
          <CartaoFlutuante className="absolute left-8 top-36 w-60" atraso={0.3}>
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-amber-400 text-amber-950"><HandHeart className="size-5" /></span>
              <div>
                <div className="text-sm font-semibold">Decisão registrada</div>
                <div className="text-xs text-neutral-500">Os pais recebem no app</div>
              </div>
            </div>
          </CartaoFlutuante>
        </div>
      </div>

      <div className="relative grid grid-cols-3 gap-4 text-sm">
        {[
          { i: <ShieldCheck className="size-5" />, t: "Saída só com o código" },
          { i: <QrCode className="size-5" />, t: "QR da família" },
          { i: <CalendarDays className="size-5" />, t: "Agenda e eventos" },
        ].map((x, n) => (
          <motion.div key={x.t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + n * 0.08 }} className="flex items-center gap-2 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur">
            {x.i}<span className="leading-tight">{x.t}</span>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

/** Moldura das telas de acesso (login, senha, escolha de igreja) */
function TelaAcesso({ titulo, subtitulo, children, rodape, comPainel = false }: { titulo: string; subtitulo?: string; children: ReactNode; rodape?: ReactNode; comPainel?: boolean }) {
  return (
    <div className={comPainel ? "relative grid min-h-dvh lg:grid-cols-[1.15fr_1fr]" : "relative grid min-h-dvh"}>
      <FundoVivo intenso />
      {comPainel && <PainelMarca />}
      <div className="relative grid place-items-center overflow-clip px-4 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={mola} className="relative w-full max-w-sm">
          <div className={comPainel ? "mb-8 flex flex-col items-center text-center lg:items-start lg:text-left" : "mb-8 flex flex-col items-center text-center"}>
            <motion.div initial={{ scale: 0.5, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...mola, delay: 0.1 }} className={comPainel ? "mb-4 lg:hidden" : "mb-4"}>
              <LogoMarca className="size-16 rounded-3xl" />
            </motion.div>
            <h1 className="text-3xl font-extrabold md:text-4xl">{titulo}</h1>
            {subtitulo && <p className="mt-1.5 text-muted-foreground">{subtitulo}</p>}
          </div>
          <div className="vidro rounded-3xl border p-6 shadow-xl">{children}</div>
          {rodape && <div className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">{rodape}</div>}
        </motion.div>
      </div>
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
    <TelaAcesso
      comPainel
      titulo="Bem-vindo de volta"
      subtitulo="Entre para cuidar do ministério infantil."
      rodape={
        <div className="flex flex-col gap-4">
          <BaixarApp className="text-left" />
          <span>Ainda não tem acesso? Peça à administração da sua igreja. Ela envia um convite para o seu WhatsApp.</span>
        </div>
      }
    >
      <AnimatePresence mode="wait">
        {aviso ? (
          <motion.div key="aviso" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-2 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-success/12 text-success"><MailCheck className="size-7" /></div>
            <p className="text-sm">{aviso}</p>
            <Button variant="outline" className="rounded-xl" onClick={() => { setAviso(""); setEsqueci(false) }}>Voltar para entrar</Button>
          </motion.div>
        ) : (
          <motion.form key={esqueci ? "esqueci" : "entrar"} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} onSubmit={enviar} className="grid gap-4">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="size-4 text-primary" /> {esqueci ? "Criar nova senha" : "Entrar"}</h2>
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
            <Button type="submit" size="lg" disabled={enviando} className="h-12 rounded-2xl text-base">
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
