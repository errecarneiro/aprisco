import { addDias, DIAS, isoData, MESES_LONGOS, parseData } from "./format"
import type { Evento, Repeticao } from "./types"

/** Um dia concreto de um evento (evento único, dia de uma série ou dia alterado) */
export type Ocorrencia = {
  /** único por dia: "<id>:<yyyy-mm-dd>" */
  chave: string
  evento: Evento
  data: string
  /** id da série quando faz parte de uma (o próprio evento ou a série do dia alterado) */
  serieId: string | null
  /** dia que esse item ocupava na série (para alterar/apagar só ele) */
  dataNaSerie: string | null
}

export const DIAS_LONGOS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"]
const ORDINAIS = ["1º", "2º", "3º", "4º", "último"]

const diasNoMes = (ano: number, mes: number) => new Date(ano, mes + 1, 0).getDate()

/** Posição do dia da semana no mês: 0 = primeiro … 4 = último */
export function semanaDoMes(d: Date) {
  // nos últimos 7 dias do mês é "o último" (ex.: último domingo), como as igrejas costumam marcar
  if (d.getDate() + 7 > diasNoMes(d.getFullYear(), d.getMonth())) return 4
  return Math.floor((d.getDate() - 1) / 7)
}

function nEsimoDiaDaSemana(ano: number, mes: number, diaSemana: number, n: number): Date | null {
  if (n >= 4) {
    // último
    const ult = new Date(ano, mes, diasNoMes(ano, mes))
    return addDias(ult, -((ult.getDay() - diaSemana + 7) % 7))
  }
  const primeiro = new Date(ano, mes, 1)
  const dia = 1 + ((diaSemana - primeiro.getDay() + 7) % 7) + n * 7
  return dia <= diasNoMes(ano, mes) ? new Date(ano, mes, dia) : null
}

/**
 * Todas as datas de uma série, em ordem, até `fim` (inclusive).
 * Respeita "repetir até" e "repetir N vezes" (as vezes contam desde o início, como no Google).
 */
export function datasDaSerie(e: Pick<Evento, "data" | "repetir" | "intervalo" | "diasSemana" | "mensalPor" | "repetirAte" | "repetirVezes">, fim: Date): Date[] {
  const inicio = parseData(e.data)
  if (e.repetir === "nao") return inicio <= fim ? [inicio] : []
  const limite = e.repetirAte ? new Date(Math.min(fim.getTime(), parseData(e.repetirAte).getTime())) : fim
  const maxVezes = e.repetirVezes ?? Infinity
  const passo = Math.max(1, e.intervalo || 1)
  const r: Date[] = []
  const add = (d: Date) => {
    if (d < inicio || d > limite || r.length >= maxVezes) return false
    r.push(d)
    return true
  }
  const seguro = 5000

  if (e.repetir === "diario") {
    for (let i = 0, d = inicio; d <= limite && r.length < maxVezes && i < seguro; i++, d = addDias(inicio, i * passo)) add(d)
  } else if (e.repetir === "semanal") {
    const dias = (e.diasSemana?.length ? [...e.diasSemana] : [inicio.getDay()]).sort((a, b) => a - b)
    const semana0 = addDias(inicio, -inicio.getDay())
    for (let k = 0; k < seguro && r.length < maxVezes; k++) {
      const base = addDias(semana0, k * 7 * passo)
      if (base > limite) break
      for (const ds of dias) add(addDias(base, ds))
    }
  } else if (e.repetir === "mensal") {
    const ds = inicio.getDay()
    const pos = semanaDoMes(inicio)
    for (let k = 0; k < seguro && r.length < maxVezes; k++) {
      const ano = inicio.getFullYear()
      const mes = inicio.getMonth() + k * passo
      if (new Date(ano, mes, 1) > limite) break
      if (e.mensalPor === "semana") {
        const d = nEsimoDiaDaSemana(ano, mes, ds, pos)
        if (d) add(d)
      } else if (inicio.getDate() <= diasNoMes(ano, mes)) {
        // meses sem esse dia (ex.: 31) ficam de fora, como no Google
        add(new Date(ano, mes, inicio.getDate()))
      }
    }
  } else if (e.repetir === "anual") {
    for (let k = 0; k < seguro && r.length < maxVezes; k++) {
      const ano = inicio.getFullYear() + k * passo
      if (new Date(ano, 0, 1) > limite) break
      if (inicio.getDate() <= diasNoMes(ano, inicio.getMonth())) add(new Date(ano, inicio.getMonth(), inicio.getDate()))
    }
  }
  return r
}

/** Expande os eventos em dias concretos dentro do intervalo [inicio, fim] */
export function ocorrenciasEntre(eventos: Evento[], inicio: Date, fim: Date): Ocorrencia[] {
  const alterados = new Map<string, Set<string>>()
  for (const e of eventos) if (e.serieId && e.dataOriginal) {
    if (!alterados.has(e.serieId)) alterados.set(e.serieId, new Set())
    alterados.get(e.serieId)!.add(e.dataOriginal)
  }
  const ini = isoData(inicio)
  const out: Ocorrencia[] = []
  for (const e of eventos) {
    if (e.repetir === "nao") {
      if (e.data >= ini && parseData(e.data) <= fim)
        out.push({ chave: `${e.id}:${e.data}`, evento: e, data: e.data, serieId: e.serieId, dataNaSerie: e.dataOriginal })
      continue
    }
    const pular = new Set([...e.excecoes, ...(alterados.get(e.id) ?? [])])
    for (const d of datasDaSerie(e, fim)) {
      const s = isoData(d)
      if (s < ini || pular.has(s)) continue
      out.push({ chave: `${e.id}:${s}`, evento: e, data: s, serieId: e.id, dataNaSerie: s })
    }
  }
  return out.sort(compararOcorrencias)
}

export const compararOcorrencias = (a: Ocorrencia, b: Ocorrencia) =>
  a.data.localeCompare(b.data) || Number(b.evento.diaTodo) - Number(a.evento.diaTodo) || a.evento.hora.localeCompare(b.evento.hora) || a.evento.titulo.localeCompare(b.evento.titulo)

/** "Toda semana às terças e quintas, até 20 de dez." */
export function descreverRepeticao(e: Pick<Evento, "data" | "repetir" | "intervalo" | "diasSemana" | "mensalPor" | "repetirAte" | "repetirVezes">) {
  if (e.repetir === "nao") return "Não se repete"
  const d = parseData(e.data)
  const n = Math.max(1, e.intervalo || 1)
  const cada = (um: string, varios: string) => (n === 1 ? um : `A cada ${n} ${varios}`)
  let t = ""
  if (e.repetir === "diario") t = cada("Todos os dias", "dias")
  if (e.repetir === "semanal") {
    const dias = (e.diasSemana?.length ? [...e.diasSemana] : [d.getDay()]).sort((a, b) => a - b)
    const nomes = dias.length === 7 ? "todos os dias" : dias.length === 5 && !dias.includes(0) && !dias.includes(6) ? "dias úteis (seg. a sex.)" : juntar(dias.map((x) => DIAS_LONGOS[x].replace("-feira", "")))
    t = `${cada("Toda semana", "semanas")}: ${nomes}`
  }
  if (e.repetir === "mensal")
    t = `${cada("Todo mês", "meses")}, ${e.mensalPor === "semana" ? `no ${ORDINAIS[semanaDoMes(d)]} ${DIAS_LONGOS[d.getDay()].replace("-feira", "")}` : `no dia ${d.getDate()}`}`
  if (e.repetir === "anual") t = `${cada("Todo ano", "anos")}, em ${d.getDate()} de ${MESES_LONGOS[d.getMonth()].toLowerCase()}`
  if (e.repetirAte) {
    const a = parseData(e.repetirAte)
    t += `, até ${a.getDate()} de ${MESES_LONGOS[a.getMonth()].toLowerCase()} de ${a.getFullYear()}`
  } else if (e.repetirVezes) t += `, ${e.repetirVezes} vezes`
  return t
}

function juntar(l: string[]) {
  return l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`
}

/** Opções rápidas do campo "Repetir", calculadas a partir do dia escolhido */
export function opcoesRepeticao(data: string) {
  const d = parseData(data)
  const ds = DIAS_LONGOS[d.getDay()].replace("-feira", "")
  const pos = semanaDoMes(d)
  return [
    { id: "nao", rotulo: "Não se repete" },
    { id: "diario", rotulo: "Todos os dias" },
    { id: "semanal", rotulo: `Toda semana, ${d.getDay() === 0 || d.getDay() === 6 ? "no" : "na"} ${ds}` },
    { id: "uteis", rotulo: "Dias úteis (segunda a sexta)" },
    { id: "mensal-semana", rotulo: `Todo mês, ${pos === 4 ? "no último" : `no ${ORDINAIS[pos]}`} ${ds}` },
    { id: "mensal-dia", rotulo: `Todo mês, no dia ${d.getDate()}` },
    { id: "anual", rotulo: `Todo ano, em ${d.getDate()} de ${MESES_LONGOS[d.getMonth()].toLowerCase()}` },
    { id: "personalizado", rotulo: "Personalizar…" },
  ] as const
}

export const ROTULO_REPETICAO: Record<Repeticao, [string, string]> = {
  nao: ["", ""],
  diario: ["dia", "dias"],
  semanal: ["semana", "semanas"],
  mensal: ["mês", "meses"],
  anual: ["ano", "anos"],
}

/** Minutos desde 0h */
export const minutos = (h: string) => {
  const [a, b] = h.split(":").map(Number)
  return a * 60 + (b || 0)
}
/** Término efetivo (sem término = 1 hora) */
export const fimEm = (e: Pick<Evento, "hora" | "horaFim">) => (e.horaFim ? minutos(e.horaFim) : Math.min(24 * 60, minutos(e.hora) + 60))

export function textoHorario(e: Pick<Evento, "hora" | "horaFim" | "diaTodo">) {
  if (e.diaTodo) return "Dia inteiro"
  return e.horaFim ? `${e.hora} – ${e.horaFim}` : e.hora
}

/** Outros eventos no mesmo local e no mesmo horário */
export function conflitos(todas: Ocorrencia[], alvo: { data: string; hora: string; horaFim: string | null; diaTodo: boolean; localId: string | null; local: string }, ignorar: (o: Ocorrencia) => boolean) {
  if (!alvo.localId && !alvo.local.trim()) return []
  const ini = alvo.diaTodo ? 0 : minutos(alvo.hora)
  const fim = alvo.diaTodo ? 24 * 60 : fimEm(alvo)
  return todas.filter((o) => {
    if (o.data !== alvo.data || ignorar(o)) return false
    const mesmoLocal = alvo.localId ? o.evento.localId === alvo.localId : o.evento.local.trim().toLowerCase() === alvo.local.trim().toLowerCase()
    if (!mesmoLocal) return false
    const oi = o.evento.diaTodo ? 0 : minutos(o.evento.hora)
    const of = o.evento.diaTodo ? 24 * 60 : fimEm(o.evento)
    return oi < fim && ini < of
  })
}

export const tituloDia = (data: string) => {
  const d = parseData(data)
  return `${DIAS_LONGOS[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()].toLowerCase()}`
}
/** Primeiro domingo da grade do mês */
export const inicioGradeMes = (cursor: Date) => {
  const p = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  return addDias(p, -p.getDay())
}
export const inicioSemana = (d: Date) => addDias(d, -d.getDay())
export { DIAS }
