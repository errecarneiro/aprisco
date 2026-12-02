import type { Crianca, Sala } from "./types"

export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
export const MESES_LONGOS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
]
export const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]

const pad = (n: number) => String(n).padStart(2, "0")

export function parseData(s: string) {
  const [y, m, d] = s.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function isoData(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function addDias(d: Date, n: number) {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

export function hoje() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function idade(nascimento: string, ref = hoje()) {
  const n = parseData(nascimento)
  let a = ref.getFullYear() - n.getFullYear()
  if (ref < new Date(ref.getFullYear(), n.getMonth(), n.getDate())) a--
  return a
}

/** Idade em meses completos */
export function idadeMeses(nascimento: string, ref = hoje()) {
  const n = parseData(nascimento)
  let m = (ref.getFullYear() - n.getFullYear()) * 12 + (ref.getMonth() - n.getMonth())
  if (ref.getDate() < n.getDate()) m--
  return Math.max(0, m)
}

/** "2 anos", "1 ano e 3 meses", "8 meses" */
export function idadeTexto(nascimento: string) {
  const m = idadeMeses(nascimento)
  if (m < 24) return m < 12 ? `${m} ${m === 1 ? "mês" : "meses"}` : m === 12 ? "1 ano" : `1 ano e ${m - 12} ${m === 13 ? "mês" : "meses"}`
  const a = Math.floor(m / 12)
  return `${a} anos`
}

/** Limite de idade em meses -> texto (o máximo é inclusivo: 35 meses = "2 anos") */
export function limiteIdade(meses: number, maximo: boolean): { n: number; u: "anos" | "meses" } {
  if (maximo) {
    if ((meses + 1) % 12 === 0 && meses >= 11) return { n: (meses + 1) / 12 - 1, u: "anos" }
    return { n: meses, u: "meses" }
  }
  if (meses % 12 === 0 && meses >= 12) return { n: meses / 12, u: "anos" }
  return { n: meses, u: "meses" }
}

export function faixaTexto(s: Pick<Sala, "idadeMinMeses" | "idadeMaxMeses">) {
  const a = limiteIdade(s.idadeMinMeses, false)
  const b = limiteIdade(s.idadeMaxMeses, true)
  const plural = (x: { n: number; u: string }) => (x.n === 1 ? (x.u === "anos" ? "ano" : "mês") : x.u)
  if (s.idadeMinMeses === 0) return `até ${b.n} ${plural(b)}`
  if (a.u === b.u && a.n === b.n) return `${b.n} ${plural(b)}`
  if (a.u === b.u) return `${a.n} a ${b.n} ${plural(b)}`
  return `${a.n} ${plural(a)} a ${b.n} ${plural(b)}`
}

/** Sala em que a criança entra: a fixa, se houver; senão a primeira que cobre a idade */
export function salaDaCrianca(c: Pick<Crianca, "nascimento" | "salaId">, salas: Sala[]): Sala | null {
  const ativas = salas.filter((s) => s.ativa)
  if (c.salaId) {
    const fixa = ativas.find((s) => s.id === c.salaId)
    if (fixa) return fixa
  }
  const m = idadeMeses(c.nascimento)
  return ativas.filter((s) => m >= s.idadeMinMeses && m <= s.idadeMaxMeses).sort((a, b) => a.ordem - b.ordem || a.idadeMinMeses - b.idadeMinMeses)[0] ?? null
}

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

export function fmtData(s: string) {
  const d = parseData(s)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function fmtDiaMes(s: string) {
  const d = parseData(s)
  return `${d.getDate()} de ${MESES[d.getMonth()]}`
}

export function fmtHora(iso: string) {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function iniciais(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
}

export const primeiroNome = (nome: string) => nome.split(" ")[0]

/** Código de retirada: 4 caracteres sem letras/números que se confundem (O/0, I/1, B/8…) */
export function gerarCodigo(emUso: Set<string>) {
  const A = "ACDEFHJKLMNPRTUVWXY34679"
  let c = ""
  do {
    c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join("")
  } while (emUso.has(c))
  return c
}

export function saudacao() {
  const h = new Date().getHours()
  if (h < 12) return "Bom dia"
  if (h < 18) return "Boa tarde"
  return "Boa noite"
}

export const uid = () => Math.random().toString(36).slice(2, 10)

/** "29/11/2026" a partir de um ISO de data e hora */
export function fmtDiaIso(iso: string) {
  const d = new Date(iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

/** Valor para <input type="datetime-local"> no fuso do aparelho */
export function paraDataHoraLocal(d: Date) {
  return `${isoData(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const soDigitos = (s: string) => s.replace(/\D/g, "")
