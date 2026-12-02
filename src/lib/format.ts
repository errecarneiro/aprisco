export const SALAS = ["Berçário", "Maternal", "Juniores", "Pré-adolescentes"] as const
export type Sala = (typeof SALAS)[number]

export const FAIXA_ETARIA: Record<Sala, string> = {
  Berçário: "0 a 2 anos",
  Maternal: "3 a 5 anos",
  Juniores: "6 a 8 anos",
  "Pré-adolescentes": "9 a 12 anos",
}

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

export function salaPorIdade(a: number): Sala {
  if (a <= 2) return "Berçário"
  if (a <= 5) return "Maternal"
  if (a <= 8) return "Juniores"
  return "Pré-adolescentes"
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
