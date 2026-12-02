/**
 * Quem é convidado só pelo WhatsApp ganha uma conta com um e-mail técnico
 * (55DDDNUMERO@whatsapp.invalid) que nunca recebe nada. Para entrar, a pessoa digita o número.
 */
const DOMINIO_WHATSAPP = "@whatsapp.invalid"

/**
 * DDD + número (10 ou 11 dígitos), sem o 55; null se não parece um telefone do Brasil.
 * Entende do jeito que a pessoa digitar: 21983839094, 021983839094, 0xx21983839094 (com operadora),
 * +55 21 98383-9094, 005521983839094...
 */
export function telBr(t: string | null | undefined) {
  const bruto = (t ?? "").replace(/\D/g, "")
  let d = bruto.replace(/^0+/, "")
  if (/^55\d{10,11}$/.test(d)) d = d.slice(2)
  else if (d.length !== bruto.length && /^\d{12,13}$/.test(d)) d = d.slice(2) // 0 + operadora + DDD + número
  return /^\d{10,11}$/.test(d) ? d : null
}

export const emailDoTelefone = (tel: string) => `55${tel}${DOMINIO_WHATSAPP}`
export const ehContaWhatsapp = (email: string | null | undefined) => !!email && email.toLowerCase().endsWith(DOMINIO_WHATSAPP)
export const telDoEmail = (email: string | null | undefined) => (ehContaWhatsapp(email) ? telBr(email!.split("@")[0]) : null)

/** O que a pessoa digitou no login (e-mail ou número) -> e-mail da conta */
export function emailDeLogin(entrada: string): string | null {
  const t = entrada.trim()
  if (t.includes("@")) return t.toLowerCase()
  const tel = telBr(t)
  return tel ? emailDoTelefone(tel) : null
}

/** (11) 98888-7777 */
export function fmtTelefone(t: string | null | undefined) {
  const d = telBr(t)
  if (!d) return t ?? ""
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
}

/** Máscara enquanto digita */
export function mascararTelefone(v: string) {
  // tira 0 / 0xx da operadora / +55 da frente quando o número já está completo
  const d = (telBr(v) ?? v.replace(/\D/g, "").replace(/^0+/, "")).slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ""
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** Como mostrar o login de alguém: o número, se a conta é pelo WhatsApp; senão o e-mail */
export function contatoDe(email: string | null | undefined, telefone?: string | null) {
  const tel = telDoEmail(email)
  if (tel) return fmtTelefone(tel)
  return email ?? (telefone ? fmtTelefone(telefone) : "")
}

/**
 * Abre o WhatsApp com a mensagem escrita (só falta tocar em enviar).
 * Com número: direto na conversa dessa pessoa. Sem número: o WhatsApp abre a lista para escolher o contato.
 * No celular (app e navegador) vai pelo próprio aplicativo do WhatsApp; no computador, pelo WhatsApp Web.
 */
export async function abrirWhatsApp(telefone: string | null | undefined, texto: string) {
  const tel = telBr(telefone)
  const consulta = `${tel ? `phone=55${tel}&` : ""}text=${encodeURIComponent(texto)}`
  const { Capacitor } = await import("@capacitor/core")
  const nativo = Capacitor.isNativePlatform()
  const celular = nativo || /android|iphone|ipad|ipod/i.test(navigator.userAgent)
  if (!celular) {
    window.open(`https://web.whatsapp.com/send?${consulta}`, "_blank", "noopener")
    return
  }
  // endereço do próprio aplicativo do WhatsApp: abre ele direto, sem passar por página nenhuma
  window.location.href = `whatsapp://send?${consulta}`
  if (nativo) return
  // navegador do celular sem o WhatsApp instalado: cai na página oficial
  const inicio = Date.now()
  window.setTimeout(() => {
    if (document.visibilityState === "visible" && Date.now() - inicio < 2500) window.location.href = `https://api.whatsapp.com/send?${consulta}`
  }, 1500)
}
