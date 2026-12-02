import { createClient, type Session } from "@supabase/supabase-js"

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

if (!url || !chave) {
  throw new Error("Configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no arquivo .env.local")
}

/**
 * Tipo do link pelo qual a pessoa chegou (convite, nova senha…), lido antes do Supabase limpar o endereço.
 * A página /convite também preenche, depois de conferir o código.
 */
export const linkInicial: { tipo: string | null } = { tipo: new URLSearchParams(window.location.hash.slice(1)).get("type") }

export const supabase = createClient(url, chave, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

/** Onde o Supabase guarda a sessão neste aparelho */
const CHAVE_SESSAO = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`

/** A sessão salva no aparelho, lida na hora (sem esperar a internet) */
export function sessaoGuardada(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE_SESSAO) ?? "null") as Session | null
    return s?.user?.id ? s : null
  } catch {
    return null
  }
}

/** Traduz erros comuns do Supabase para mensagens claras em português */
export function mensagemErro(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e)
  if (/Invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos."
  if (/Email not confirmed/i.test(msg)) return "Confirme seu e-mail antes de entrar. Procure a mensagem na sua caixa de entrada."
  if (/User already registered/i.test(msg)) return "Já existe uma conta com esse e-mail. Use Entrar."
  if (/Password should be at least/i.test(msg)) return "A senha precisa ter pelo menos 6 caracteres."
  if (/rate limit/i.test(msg)) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo."
  if (/Código não confere/i.test(msg)) return "Código não confere."
  if (/Evento lotado/i.test(msg)) return "Esse evento já está lotado."
  if (/Somente a equipe/i.test(msg) || /row-level security/i.test(msg)) return "Você não tem permissão para fazer isso."
  if (/salas_nome_unico/i.test(msg)) return "Já existe uma sala com esse nome."
  if (/salas_check|idade_max_meses/i.test(msg)) return "A idade final precisa ser maior que a inicial."
  if (/Failed to fetch|NetworkError|AbortError|Load failed/i.test(msg)) return "Sem conexão com a internet. Tente de novo."
  return msg
}
