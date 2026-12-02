// Função de convite: dá acesso a uma pessoa numa igreja e gera o link para ela criar a senha.
// Roda no servidor do Supabase com a chave de serviço (nunca vai para o navegador).
import { createClient } from "npm:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const PAPEIS = ["admin", "equipe", "responsavel"] as const
type Papel = (typeof PAPEIS)[number]

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } })
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  if (req.method !== "POST") return resposta({ erro: "Método não permitido" }, 405)

  const url = Deno.env.get("SUPABASE_URL")!
  const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  const autorizacao = req.headers.get("Authorization") ?? ""
  const admin = createClient(url, servico, { auth: { persistSession: false } })

  // Quem está pedindo?
  const token = autorizacao.replace(/^Bearer\s+/i, "")
  const { data: quem } = await admin.auth.getUser(token)
  if (!quem?.user) return resposta({ erro: "Faça login novamente." }, 401)

  let corpo: { igreja_id?: string; email?: string; nome?: string; papel?: Papel; redirect_to?: string }
  try {
    corpo = await req.json()
  } catch {
    return resposta({ erro: "Pedido inválido." }, 400)
  }
  const igrejaId = String(corpo.igreja_id ?? "")
  const email = String(corpo.email ?? "").trim().toLowerCase()
  const nome = String(corpo.nome ?? "").trim()
  const papel = corpo.papel as Papel
  const redirectTo = String(corpo.redirect_to ?? "")

  if (!igrejaId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return resposta({ erro: "Informe um e-mail válido." }, 400)
  if (!PAPEIS.includes(papel)) return resposta({ erro: "Cargo inválido." }, 400)
  if (!/^https:\/\/|^http:\/\/localhost(:\d+)?/.test(redirectTo)) return resposta({ erro: "Endereço de retorno inválido." }, 400)

  // Permissão: desenvolvedor e administrador convidam qualquer cargo; equipe só responsáveis
  const [{ data: perfil }, { data: vinculo }] = await Promise.all([
    admin.from("perfis").select("desenvolvedor").eq("id", quem.user.id).maybeSingle(),
    admin.from("membros").select("papel").eq("igreja_id", igrejaId).eq("usuario_id", quem.user.id).maybeSingle(),
  ])
  const dev = perfil?.desenvolvedor === true
  const meuPapel = vinculo?.papel as Papel | undefined
  const pode = dev || meuPapel === "admin" || (meuPapel === "equipe" && papel === "responsavel")
  if (!pode) return resposta({ erro: "Você não tem permissão para dar esse acesso." }, 403)

  // Cria ou atualiza o vínculo com a igreja
  const { data: existente } = await admin.from("membros").select("id, papel").eq("igreja_id", igrejaId).eq("email", email).maybeSingle()
  if (existente) {
    if (existente.papel !== papel) {
      if (!(dev || meuPapel === "admin")) return resposta({ erro: "Só a administração muda o cargo de alguém." }, 403)
      const { error } = await admin.from("membros").update({ papel, ...(nome ? { nome } : {}) }).eq("id", existente.id)
      if (error) return resposta({ erro: error.message }, 500)
    }
  } else {
    const { error } = await admin.from("membros").insert({ igreja_id: igrejaId, email, nome, papel, convidado_por: quem.user.id })
    if (error) return resposta({ erro: error.message }, 500)
  }

  // A pessoa já tem conta com senha? Então não precisa de link: é só entrar.
  const { data: conta } = await admin.from("perfis").select("id, precisa_senha").eq("email", email).maybeSingle()
  if (conta && !conta.precisa_senha) return resposta({ status: "ativo" })

  // Gera o link (sem enviar e-mail: o administrador manda pelo WhatsApp)
  const { data: link, error } = conta
    ? await admin.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo } })
    : await admin.auth.admin.generateLink({ type: "invite", email, options: { redirectTo, data: { nome } } })
  if (error || !link?.properties?.action_link) return resposta({ erro: error?.message ?? "Não foi possível gerar o link." }, 500)

  return resposta({ status: conta ? "pendente" : "convidado", link: link.properties.action_link })
})
