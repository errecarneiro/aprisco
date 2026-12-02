import { useSyncExternalStore } from "react"

/**
 * Modo leve: em celular simples o Aprisco tira os efeitos mais pesados (vidro desfocado,
 * enfeites em loop, listas que se reorganizam animadas). Liga sozinho:
 *  - pelo aparelho (pouca memória ou processador, economia de dados, "reduzir movimento");
 *  - ou medindo: se nos primeiros segundos a tela engasga, liga e fica lembrado.
 */
const CHAVE = "aprisco-leve"
let leve = false
const ouvintes = new Set<() => void>()

function definir(v: boolean, lembrar = false) {
  if (lembrar) {
    try {
      localStorage.setItem(CHAVE, v ? "1" : "0")
    } catch {
      /* sem armazenamento: vale só agora */
    }
  }
  if (v === leve) return
  leve = v
  document.documentElement.classList.toggle("leve", v)
  ouvintes.forEach((f) => f())
}

function lembrado() {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

export function iniciarDesempenho() {
  const salvo = lembrado()
  if (salvo === "1") return definir(true)
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const fraco =
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 3) ||
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 4) ||
    nav.connection?.saveData === true ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  if (fraco) definir(true)
}

/** Mede a fluidez por ~2 s depois que o app aparece; se engasgar, liga o modo leve (e lembra) */
export function medirFluidez() {
  if (leve || lembrado() !== null || typeof requestAnimationFrame !== "function") return
  let inicio = 0
  let anterior = 0
  let quadros = 0
  let lentos = 0
  const passo = (t: number) => {
    if (document.visibilityState !== "visible") return // aba escondida: não dá para medir
    if (!inicio) inicio = anterior = t
    else {
      quadros++
      if (t - anterior > 34) lentos++ // abaixo de ~30 quadros por segundo
      anterior = t
    }
    if (t - inicio < 2000) return void requestAnimationFrame(passo)
    if (quadros > 10) definir(quadros < 70 || lentos / quadros > 0.25, true)
  }
  window.setTimeout(() => requestAnimationFrame(passo), 600)
}

export const ehLeve = () => leve

export function useLeve() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => leve,
  )
}
