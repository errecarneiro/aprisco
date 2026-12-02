// Função de convite: dá acesso a uma pessoa numa igreja e gera o link para ela criar a senha.
// Roda no servidor do Supabase com a chave de serviço (nunca vai para o navegador).
// A pessoa pode ser convidada só pelo WhatsApp: nesse caso a conta usa um e-mail técnico
// (55DDDNUMERO@whatsapp.invalid) que nunca recebe nada, e ela entra digitando o número.
import { createClient } from "npm:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

/** O link vai sempre para o endereço do Aprisco (nunca localhost nem o endereço do Supabase) */
const SITE = "https://aprisco-roan.vercel.app"

const PAPEIS = ["admin", "equipe", "responsavel"] as const
type Papel = (typeof PAPEIS)[number]

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } })
}

/** DDD + número (10 ou 11 dígitos), sem o 55. Mesma regra de src/lib/contato.ts e private.tel_br */
function telBr(t: string) {
  const bruto = t.replace(/\D/g, "")
  let d = bruto.replace(/^0+/, "")
  if (/^55\d{10,11}$/.test(d)) d = d.slice(2)
  else if (d.length !== bruto.length && /^\d{12,13}$/.test(d)) d = d.slice(2) // 0 + operadora + DDD + número
  return /^\d{10,11}$/.test(d) ? d : null
}
const emailDoTelefone = (tel: string) => `55${tel}@whatsapp.invalid`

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

  let corpo: { igreja_id?: string; email?: string; telefone?: string; nome?: string; papel?: Papel; nova_senha?: boolean }
  try {
    corpo = await req.json()
  } catch {
    return resposta({ erro: "Pedido inválido." }, 400)
  }
  const igrejaId = String(corpo.igreja_id ?? "")
  const emailInformado = String(corpo.email ?? "").trim().toLowerCase()
  const telInformado = String(corpo.telefone ?? "").trim()
  const nome = String(corpo.nome ?? "").trim()
  const papel = corpo.papel as Papel
  const novaSenha = corpo.nova_senha === true

  if (!igrejaId) return resposta({ erro: "Escolha a igreja." }, 400)
  if (emailInformado && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInformado)) return resposta({ erro: "E-mail inválido." }, 400)
  if (emailInformado.endsWith("@whatsapp.invalid") && !novaSenha) return resposta({ erro: "E-mail inválido." }, 400)
  const tel = telInformado ? telBr(telInformado) : null
  if (telInformado && !tel) return resposta({ erro: "WhatsApp inválido. Use DDD + número, ex.: (11) 98888-7777." }, 400)
  if (!emailInformado && !tel) return resposta({ erro: "Informe o WhatsApp ou o e-mail da pessoa." }, 400)
  if (!PAPEIS.includes(papel)) return resposta({ erro: "Cargo inválido." }, 400)

  // Permissão: desenvolvedor e administrador convidam qualquer cargo; equipe só responsáveis
  const [{ data: perfil }, { data: vinculo }] = await Promise.all([
    admin.from("perfis").select("desenvolvedor").eq("id", quem.user.id).maybeSingle(),
    admin.from("membros").select("papel").eq("igreja_id", igrejaId).eq("usuario_id", quem.user.id).maybeSingle(),
  ])
  const dev = perfil?.desenvolvedor === true
  const meuPapel = vinculo?.papel as Papel | undefined
  const pode = dev || meuPapel === "admin" || (meuPapel === "equipe" && papel === "responsavel")
  if (!pode) return resposta({ erro: "Você não tem permissão para dar esse acesso." }, 403)

  // Qual conta? Com e-mail, a do e-mail. Só com WhatsApp, a conta cujo login é esse número.
  // (O telefone que alguém escreve no próprio perfil não é verificado, então nunca serve para achar conta.)
  const email = emailInformado || emailDoTelefone(tel!)

  // Cria ou atualiza o vínculo com a igreja
  const { data: existente } = await admin.from("membros").select("id, papel, telefone").eq("igreja_id", igrejaId).eq("email", email).maybeSingle()
  if (existente) {
    const mudancas: Record<string, unknown> = {}
    if (existente.papel !== papel) {
      if (!(dev || meuPapel === "admin")) return resposta({ erro: "Só a administração muda o cargo de alguém." }, 403)
      mudancas.papel = papel
    }
    if (nome) mudancas.nome = nome
    if (tel && !existente.telefone) mudancas.telefone = tel
    if (Object.keys(mudancas).length) {
      const { error } = await admin.from("membros").update(mudancas).eq("id", existente.id)
      if (error) return resposta({ erro: error.message }, 500)
    }
  } else {
    const { error } = await admin.from("membros").insert({ igreja_id: igrejaId, email, telefone: tel, nome, papel, convidado_por: quem.user.id })
    if (error) return resposta({ erro: error.message }, 500)
  }

  const login = email.endsWith("@whatsapp.invalid") ? "whatsapp" : "email"

  // A pessoa já tem conta com senha? Então não precisa de link: é só entrar (a não ser que tenha esquecido a senha).
  const { data: conta } = await admin.from("perfis").select("id, precisa_senha, desenvolvedor").eq("email", email).maybeSingle()
  if (conta && !conta.precisa_senha && !novaSenha) return resposta({ status: "ativo", login })

  // O link de nova senha abre a conta da pessoa, então só vale para quem entra pelo WhatsApp
  // (quem tem e-mail usa "Esqueci a senha"), e só se quem pede é administrador de TODAS as igrejas dela.
  if (conta && !conta.precisa_senha && novaSenha) {
    if (login !== "whatsapp") return resposta({ erro: "Essa pessoa entra com e-mail: ela mesma pode usar \"Esqueci a senha\"." }, 400)
    if (conta.desenvolvedor) return resposta({ erro: "Não é possível gerar nova senha para essa conta." }, 403)
    if (!dev) {
      if (meuPapel !== "admin") return resposta({ erro: "Só a administração gera um link de nova senha." }, 403)
      const [{ data: vinculos }, { data: comoPai }] = await Promise.all([
        admin.from("membros").select("igreja_id").eq("usuario_id", conta.id),
        admin.from("responsaveis").select("igreja_id").eq("usuario_id", conta.id),
      ])
      const igrejas = new Set([...(vinculos ?? []), ...(comoPai ?? [])].map((v) => v.igreja_id))
      for (const outra of igrejas) {
        if (outra === igrejaId) continue
        const { data: naOutra } = await admin.from("membros").select("papel").eq("igreja_id", outra).eq("usuario_id", quem.user.id).maybeSingle()
        if (naOutra?.papel !== "admin") return resposta({ erro: "Essa pessoa também participa de outra igreja. Peça à administração de lá." }, 403)
      }
    }
  }

  // Gera o código de acesso (sem enviar e-mail: quem convida manda pelo WhatsApp)
  const tipo = conta ? (conta.precisa_senha ? "magiclink" : "recovery") : "invite"
  const { data: link, error } = tipo === "invite"
    ? await admin.auth.admin.generateLink({ type: "invite", email, options: { redirectTo: SITE, data: { nome } } })
    : await admin.auth.admin.generateLink({ type: tipo, email, options: { redirectTo: SITE } })
  const codigo = link?.properties?.hashed_token
  if (error || !codigo) return resposta({ erro: error?.message ?? "Não foi possível gerar o link." }, 500)

  // O link é do próprio Aprisco e o código vai depois do "#": não aparece em registro de servidor nenhum,
  // e a prévia do WhatsApp (que abre links sozinha) não consegue gastar o convite antes da pessoa.
  // A página /convite confere o código e já leva ao primeiro acesso.
  return resposta({ status: tipo === "recovery" ? "nova_senha" : conta ? "pendente" : "convidado", link: `${SITE}/convite#c=${codigo}&t=${tipo}`, login })
})
