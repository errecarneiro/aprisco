import { useState, type FormEvent, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, Building2, CalendarDays, Check, Download, ChevronRight, HandHeart, KeyRound, Loader2, LogOut, MailCheck, MessageCircle, Plus, QrCode, ShieldCheck, ShieldQuestion, Sparkles } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mensagemErro, supabase, linkInicial } from "@/lib/supabase"
import { contatoDe, ehContaWhatsapp, emailDeLogin, mascararTelefone, telBr } from "@/lib/contato"
import { cn } from "@/lib/utils"
import { CapturaRosto } from "@/components/CapturaRosto"
import { useApp } from "@/lib/store"
import { mola } from "@/lib/motion"
import { ROTULO_PAPEL } from "@/lib/types"
import { NovaIgreja } from "@/pages/Igrejas"
import { FundoVivo, LogoMarca, Luz } from "@/components/Marca"
import { BaixarApp } from "@/components/BaixarApp"
import { Capacitor } from "@capacitor/core"
import { LINK_APK, SITE } from "@/lib/versaoApp"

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
      <Luz className="-right-40 -top-40 size-[36rem]" cor="var(--sun)" forca={40} respirar duracao={9} />
      <Luz className="-bottom-56 -left-40 size-[42rem]" cor="oklch(0.7 0.2 320)" forca={28} respirar duracao={12} />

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
    const entrada = String(f.get("email") ?? "").trim()
    const email = emailDeLogin(entrada)
    const senha = String(f.get("senha") ?? "")
    setErro("")
    if (!email) return setErro("Digite o seu e-mail ou o seu número com DDD.")
    if (esqueci && ehContaWhatsapp(email)) {
      setAviso("Quem entra pelo número pede um link de nova senha para a administração da igreja. Ela gera o link e manda para você.")
      return
    }
    setEnviando(true)
    try {
      if (!esqueci) {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      } else {
        // sempre o endereço do Aprisco (dentro do app Android a página é local)
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: SITE })
        if (error) throw error
        setAviso(`Se ${entrada} tiver acesso, vai chegar um link para criar uma nova senha.`)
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
          <span>Ainda não tem acesso? Peça à administração da sua igreja. Ela envia um convite para você.</span>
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
              <Label htmlFor="email">E-mail ou número</Label>
              <Input id="email" name="email" type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="seu e-mail ou número com DDD" className="h-11 rounded-xl" />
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
              <p className="text-sm text-muted-foreground">Digite seu e-mail e enviaremos um link para você criar uma nova senha. Se você entra pelo número, peça o link à administração da igreja.</p>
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

/* ---------------- Primeiro acesso: dados, foto e senha ---------------- */
type Passo = "dados" | "foto" | "senha"

export function DefinirSenha() {
  const { perfil, sessao, sair, fotos } = useApp()
  const precisaCadastro = perfil?.cadastro_completo === false
  const passos: Passo[] = precisaCadastro ? ["dados", "foto", "senha"] : ["senha"]
  const [passo, setPasso] = useState<Passo>(passos[0])
  const [direcao, setDirecao] = useState(1)
  const n = passos.indexOf(passo)
  const nome = perfil?.nome?.split(" ")[0]
  const login = contatoDe(sessao?.user.email)

  const [dados, setDados] = useState(() => ({
    nome: perfil?.nome ?? "",
    telefone: perfil?.telefone ? mascararTelefone(perfil.telefone) : "",
    email: perfil?.email_contato ?? "",
  }))
  const [foto, setFoto] = useState<Blob | null>(null)

  const ir = (p: Passo) => { setDirecao(passos.indexOf(p) > n ? 1 : -1); setPasso(p) }
  const titulos: Record<Passo, [string, string]> = {
    dados: [nome ? `Olá, ${nome}!` : "Bem-vindo!", "Confira os seus dados"],
    foto: ["Sua foto", "Ajuda a equipe a reconhecer você"],
    senha: [nome ? `Quase lá, ${nome}` : "Crie sua senha", precisaCadastro ? "Agora crie a sua senha" : "Crie sua senha para entrar no Aprisco"],
  }

  return (
    <TelaAcesso titulo={titulos[passo][0]} subtitulo={titulos[passo][1]}>
      {passos.length > 1 && (
        <div className="mb-5 flex items-center justify-center gap-2" aria-label={`Passo ${n + 1} de ${passos.length}`}>
          {passos.map((p, i) => (
            <motion.span key={p} animate={{ width: i === n ? 28 : 8, opacity: i <= n ? 1 : 0.35 }} transition={mola} className={cn("h-2 rounded-full", i <= n ? "bg-marca" : "bg-muted-foreground")} />
          ))}
        </div>
      )}
      <AnimatePresence mode="wait" initial={false} custom={direcao}>
        <motion.div
          key={passo}
          custom={direcao}
          initial={{ opacity: 0, x: 24 * direcao }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 * direcao }}
          transition={{ duration: 0.22 }}
        >
          {passo === "dados" && <PassoDados login={login} whatsappNoLogin={ehContaWhatsapp(sessao?.user.email)} dados={dados} setDados={setDados} avancar={() => ir("foto")} sair={sair} />}
          {passo === "foto" && (
            <PassoFoto
              fotoAtual={perfil?.foto ? fotos[perfil.foto] : null}
              foto={foto}
              setFoto={setFoto}
              voltar={() => ir("dados")}
              dados={dados}
              avancar={() => ir("senha")}
            />
          )}
          {passo === "senha" && <PassoSenha login={login} voltar={precisaCadastro ? () => ir("foto") : undefined} sair={sair} />}
        </motion.div>
      </AnimatePresence>
    </TelaAcesso>
  )
}

type Dados = { nome: string; telefone: string; email: string }

function PassoDados({ login, whatsappNoLogin, dados, setDados, avancar, sair }: { login: string; whatsappNoLogin: boolean; dados: Dados; setDados: (d: Dados) => void; avancar: () => void; sair: () => Promise<void> }) {
  const [erro, setErro] = useState("")
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (dados.nome.trim().length < 2) return setErro("Escreva o seu nome.")
        if (!whatsappNoLogin && !telBr(dados.telefone)) return setErro("Coloque o seu WhatsApp com DDD.")
        if (dados.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) return setErro("Esse e-mail não parece certo.")
        setErro("")
        avancar()
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="pa-nome">Seu nome</Label>
        <Input id="pa-nome" value={dados.nome} onChange={(e) => setDados({ ...dados, nome: e.target.value })} autoComplete="name" required className="h-11 rounded-xl" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pa-tel">WhatsApp</Label>
        {whatsappNoLogin ? (
          <div className="flex h-11 items-center gap-2 rounded-xl bg-muted/70 px-3 text-sm">
            <MessageCircle className="size-4 text-[#1fa855]" /> <span className="font-medium">{login}</span>
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-success"><Check className="size-3.5" /> é o seu login</span>
          </div>
        ) : (
          <Input id="pa-tel" inputMode="tel" autoComplete="tel" value={dados.telefone} onChange={(e) => setDados({ ...dados, telefone: mascararTelefone(e.target.value) })} placeholder="(11) 90000-0000" className="h-11 rounded-xl" />
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pa-email">E-mail {whatsappNoLogin && <span className="font-normal text-muted-foreground">(opcional)</span>}</Label>
        {whatsappNoLogin ? (
          <Input id="pa-email" type="email" autoComplete="email" value={dados.email} onChange={(e) => setDados({ ...dados, email: e.target.value })} placeholder="nome@exemplo.com" className="h-11 rounded-xl" />
        ) : (
          <div className="flex h-11 items-center gap-2 rounded-xl bg-muted/70 px-3 text-sm">
            <KeyRound className="size-4 text-primary" /> <span className="min-w-0 truncate font-medium">{login}</span>
          </div>
        )}
      </div>
      <Erro texto={erro} />
      <Button type="submit" size="lg" className="h-12 rounded-2xl text-base">Continuar <ChevronRight /></Button>
      <button type="button" onClick={() => void sair()} className="text-sm font-medium text-muted-foreground hover:text-foreground">Não sou eu</button>
    </form>
  )
}

function PassoFoto({ fotoAtual, foto, setFoto, voltar, dados, avancar }: { fotoAtual: string | null | undefined; foto: Blob | null; setFoto: (b: Blob | null) => void; voltar: () => void; dados: Dados; avancar: () => void }) {
  const { salvarMeuPerfil, perfil } = useApp()
  const [enviando, setEnviando] = useState(false)
  const salvar = async (comFoto: boolean) => {
    setEnviando(true)
    try {
      await salvarMeuPerfil({ nome: dados.nome.trim(), telefone: dados.telefone, email: dados.email.trim(), foto: comFoto ? foto : null })
      // quem já tinha senha (link de acesso) termina aqui
      if (perfil && !perfil.precisa_senha && linkInicial.tipo !== "recovery") {
        useApp.setState({ definirSenha: false })
        toast.success("Tudo pronto. Bem-vindo!")
      } else avancar()
    } catch (err) {
      toast.error(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }
  const temFoto = !!foto || !!fotoAtual
  return (
    <div className="grid gap-4">
      <p className="text-center text-sm text-muted-foreground">Uma foto do seu rosto, de frente e com boa luz. Só a equipe da igreja vê.</p>
      <CapturaRosto fotoAtual={fotoAtual} aoEscolher={setFoto} />
      <Button size="lg" className="h-12 rounded-2xl text-base" disabled={!temFoto || enviando} onClick={() => void salvar(!!foto)}>
        {enviando && <Loader2 className="animate-spin" />} Continuar <ChevronRight />
      </Button>
      <div className="flex items-center justify-between">
        <button type="button" onClick={voltar} className="text-sm font-medium text-muted-foreground hover:text-foreground">Voltar</button>
        {!temFoto && <button type="button" disabled={enviando} onClick={() => void salvar(false)} className="text-sm font-medium text-muted-foreground hover:text-foreground">Pular por agora</button>}
      </div>
    </div>
  )
}

function PassoSenha({ login, voltar, sair }: { login: string; voltar?: () => void; sair: () => Promise<void> }) {
  const salvarSenha = useApp((s) => s.salvarSenha)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")
  return (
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
        <span className="min-w-0">
          <span className="block text-xs text-muted-foreground">Para entrar, você vai usar</span>
          <span className="block truncate font-medium">{login}</span>
        </span>
      </div>
      {/* ajuda o gerenciador de senhas a guardar o login certo */}
      <input type="text" name="usuario" autoComplete="username" value={login} readOnly hidden />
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
      {voltar ? (
        <button type="button" onClick={voltar} className="text-sm font-medium text-muted-foreground hover:text-foreground">Voltar</button>
      ) : (
        <button type="button" onClick={() => void sair()} className="text-sm font-medium text-muted-foreground hover:text-foreground">Não sou eu</button>
      )}
    </form>
  )
}

/* ---------------- Conta criada (fim do convite) ---------------- */
/** Última tela do primeiro acesso: mostra grande como entrar da próxima vez e, no Android, já instala o app */
export function BoasVindas() {
  const { perfil, sessao } = useApp()
  const [baixou, setBaixou] = useState(false)
  const nome = perfil?.nome?.split(" ")[0]
  const login = contatoDe(sessao?.user.email)
  const porNumero = ehContaWhatsapp(sessao?.user.email)
  const android = /android/i.test(navigator.userAgent) && !Capacitor.isNativePlatform()
  const comecar = () => useApp.setState({ boasVindas: false })

  return (
    <TelaAcesso titulo={nome ? `Tudo pronto, ${nome}!` : "Tudo pronto!"} subtitulo="Sua conta no Aprisco está criada.">
      <div className="grid gap-4">
        <div className="rounded-2xl bg-warm p-4 text-center">
          <div className="text-sm text-muted-foreground">Da próxima vez, para entrar, use {porNumero ? "o seu número" : "o seu e-mail"}</div>
          <div className="mt-1 break-all font-display text-2xl font-extrabold tracking-tight">{login}</div>
          <div className="mt-1 text-sm text-muted-foreground">e a senha que você acabou de criar.</div>
        </div>

        {android && (
          <div className="grid gap-3 rounded-2xl border p-4">
            <div className="font-semibold">Coloque o Aprisco na tela do celular</div>
            {baixou ? (
              <ol className="grid gap-2 text-sm">
                <li><b>1.</b> Toque no arquivo <b>aprisco.apk</b> que apareceu lá em cima (ou em Downloads).</li>
                <li><b>2.</b> Se pedir, toque em <b>Configurações</b> e ligue <b>Permitir desta fonte</b>.</li>
                <li><b>3.</b> Toque em <b>Instalar</b>. Pronto!</li>
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">Fica como um aplicativo, abre na hora e funciona até sem internet.</p>
            )}
            <Button asChild size="lg" className="h-14 rounded-2xl text-lg">
              <a href={LINK_APK} download="aprisco.apk" onClick={() => setBaixou(true)}><Download /> {baixou ? "Baixar de novo" : "Instalar o app"}</a>
            </Button>
          </div>
        )}

        <Button size="lg" variant={android ? "outline" : "default"} className="h-14 rounded-2xl text-lg" onClick={comecar}>
          {android ? "Agora não, usar por aqui" : "Começar a usar"} <ArrowRight />
        </Button>
        {!android && !Capacitor.isNativePlatform() && <p className="text-center text-xs text-muted-foreground">O endereço é {SITE.replace("https://", "")}</p>}
      </div>
    </TelaAcesso>
  )
}

/* ---------------- Sem acesso ---------------- */
export function SemAcesso() {
  const { sessao, sair } = useApp()
  return (
    <TelaAcesso titulo="Quase lá" subtitulo={contatoDe(sessao?.user.email)}>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-warm text-muted-foreground"><ShieldQuestion className="size-7" /></div>
        <p className="text-sm">Sua conta ainda não está ligada a nenhuma igreja. Peça à administração da sua igreja para liberar o seu acesso com este e-mail ou número.</p>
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
