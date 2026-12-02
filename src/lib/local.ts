/**
 * O que fica guardado no aparelho (IndexedDB), no estilo do Field-Neo:
 *  - a última cópia dos dados de cada igreja, para o app abrir na hora (e funcionar sem internet);
 *  - a fila do que foi feito sem sinal (check-in e saída), enviada quando a internet volta.
 */
import { createStore, del, get, keys, set } from "idb-keyval"

const banco = createStore("aprisco", "dados")

export async function lerLocal<T>(chave: string): Promise<T | undefined> {
  try {
    return await get<T>(chave, banco)
  } catch {
    return undefined
  }
}

export async function gravarLocal(chave: string, valor: unknown) {
  try {
    await set(chave, valor, banco)
  } catch {
    /* sem espaço ou modo privado: segue sem cópia local */
  }
}

export async function apagarLocal(chave: string) {
  try {
    await del(chave, banco)
  } catch {
    /* nada a fazer */
  }
}

/** Apaga tudo o que ficou guardado de uma pessoa (menos a fila do que ainda não foi enviado) */
export async function apagarCopiasDe(usuario: string) {
  try {
    const todas = await keys(banco)
    await Promise.all(todas.filter((k) => typeof k === "string" && (k === `base:${usuario}` || k.startsWith(`igreja:${usuario}:`))).map((k) => del(k, banco)))
  } catch {
    /* nada a fazer */
  }
}

/** Identificador único gerado aqui mesmo (funciona também em celulares antigos) */
export function novoId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Sinal que desiste do pedido depois de um tempo (internet que "pendura") */
export function limite(ms: number) {
  const c = new AbortController()
  setTimeout(() => c.abort(), ms)
  return c.signal
}

/** Falhou por falta de internet (e não porque o servidor recusou)? */
export function ehErroDeRede(e: unknown) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "")
  return /Failed to fetch|NetworkError|Load failed|network|ERR_INTERNET|ERR_NAME_NOT_RESOLVED|timed? ?out|fetch failed|abort/i.test(msg)
}

/** Operações feitas sem sinal, enviadas na ordem em que aconteceram */
type Comum = { id: string; igrejaId: string; checkinId: string; quando: string; erro?: string }
export type OperacaoPendente = Comum &
  (
    | { tipo: "checkin"; criancaId: string; salaId: string; sala: string; observacao: string; codigo: string; registradoNome: string | null }
    | { tipo: "saida"; codigo: string; retiradoPor: string }
    | { tipo: "saidaManual"; retiradoPor: string; motivo: string }
  )

const chaveFila = (usuario: string) => `fila:${usuario}`
export const lerFila = async (usuario: string) => (await lerLocal<OperacaoPendente[]>(chaveFila(usuario))) ?? []
export const gravarFila = (usuario: string, fila: OperacaoPendente[]) => gravarLocal(chaveFila(usuario), fila)

/** Mesmo alfabeto do servidor (sem letras que se confundem: O/0, I/1, B/8...) */
const ALFABETO = "ACDEFHJKLMNPRTUVWXY34679"
export function gerarCodigo(emUso: Set<string>) {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(4))
    const codigo = Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("")
    if (!emUso.has(codigo)) return codigo
  }
}
