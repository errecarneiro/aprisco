/**
 * Quem é convidado só pelo WhatsApp ganha uma conta com um e-mail técnico
 * (55DDDNUMERO@whatsapp.invalid) que nunca recebe nada. Para entrar, a pessoa digita o número.
 */
const DOMINIO_WHATSAPP = "@whatsapp.invalid"

/** DDD + número (10 ou 11 dígitos), sem o 55; null se não parece um celular/telefone do Brasil */
export function telBr(t: string | null | undefined) {
  const d = (t ?? "").replace(/\D/g, "")
  if (/^55\d{10,11}$/.test(d)) return d.slice(2)
  return /^\d{10,11}$/.test(d) ? d : null
}

export const emailDoTelefone = (tel: string) => `55${tel}${DOMINIO_WHATSAPP}`
export const ehContaWhatsapp = (email: string | null | undefined) => !!email && email.toLowerCase().endsWith(DOMINIO_WHATSAPP)
export const telDoEmail = (email: string | null | undefined) => (ehContaWhatsapp(email) ? telBr(email!.split("@")[0]) : null)

/** O que a pessoa digitou no login (e-mail ou WhatsApp) -> e-mail da conta */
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
  const d = v.replace(/\D/g, "").slice(0, 11)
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
