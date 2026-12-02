import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "motion/react"
import { ArrowRight, Clock, Loader2, RefreshCw, WifiOff } from "lucide-react"
import type { EmailOtpType } from "@supabase/supabase-js"
import { Button } from "@/components/ui/button"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { linkInicial, supabase } from "@/lib/supabase"
import { ehErroDeRede } from "@/lib/local"
import { useApp } from "@/lib/store"
import { sobe } from "@/lib/motion"

const TIPOS: EmailOtpType[] = ["invite", "magiclink", "recovery"]

/** Lido uma vez só: o código sai do endereço na hora (não fica no histórico nem em print de tela) */
const lido = (() => {
  const p = new URLSearchParams(window.location.hash.slice(1))
  const codigo = p.get("c")
  const tipo = p.get("t") as EmailOtpType | null
  return codigo && tipo && TIPOS.includes(tipo) && window.location.pathname.startsWith("/convite") ? { codigo, tipo } : null
})()
let conferindo: Promise<{ error: unknown }> | null = null

/**
 * aprisco.../convite#c=…: o link que a pessoa recebe no WhatsApp.
 * Confere o código e já abre o primeiro acesso (dados, foto e senha), um passo por tela.
 */
export default function AbrirConvite() {
  const navigate = useNavigate()
  const [estado, setEstado] = useState<"abrindo" | "invalido" | "sem-internet">(lido ? "abrindo" : "invalido")

  const abrir = async () => {
    if (!lido) return
    setEstado("abrindo")
    linkInicial.tipo = lido.tipo
    // nova senha: a tela de criar senha aparece mesmo para quem já tinha uma
    if (lido.tipo === "recovery") useApp.setState({ definirSenha: true })
    conferindo ??= supabase.auth.verifyOtp({ token_hash: lido.codigo, type: lido.tipo })
    const { error } = await conferindo
    if (!error) return navigate("/", { replace: true })
    conferindo = null
    if (ehErroDeRede(error)) return setEstado("sem-internet")
    useApp.setState({ definirSenha: false })
    // o link já tinha sido aberto neste aparelho: a pessoa já está dentro, segue de onde parou
    const { data } = await supabase.auth.getSession()
    if (data.session) return navigate("/", { replace: true })
    setEstado("invalido")
  }

  useEffect(() => {
    document.title = "Seu convite · Aprisco"
    window.history.replaceState(null, "", "/convite")
    void abrir()
    // só ao abrir a página
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative grid min-h-dvh place-items-center px-5 py-10">
      <FundoVivo intenso />
      <motion.main variants={sobe} initial="oculto" animate="visivel" className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
        <LogoMarca className="size-20 rounded-[28px]" animar={false} />
        {estado === "abrindo" && (
          <>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Abrindo seu convite…</h1>
            <Loader2 className="size-8 animate-spin text-primary" aria-label="Carregando" />
          </>
        )}
        {estado === "sem-internet" && (
          <>
            <WifiOff className="size-10 text-sun-foreground dark:text-sun" />
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Sem internet agora</h1>
            <p className="text-lg text-muted-foreground">Conecte no Wi-Fi ou nos dados do celular e toque no botão.</p>
            <Button size="lg" className="h-14 w-full rounded-2xl text-lg" onClick={() => void abrir()}><RefreshCw /> Tentar de novo</Button>
          </>
        )}
        {estado === "invalido" && (
          <>
            <Clock className="size-10 text-primary" />
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Este link já foi usado ou venceu</h1>
            <p className="text-lg text-muted-foreground">Sem problema: peça um link novo para quem te convidou. É só mandar uma mensagem.</p>
            <p className="text-base text-muted-foreground">Já criou sua senha? Então é só entrar.</p>
            <Button size="lg" className="h-14 w-full rounded-2xl text-lg" onClick={() => navigate("/", { replace: true })}>Entrar no Aprisco <ArrowRight /></Button>
          </>
        )}
      </motion.main>
    </div>
  )
}
