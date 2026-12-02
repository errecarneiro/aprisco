import { Capacitor } from "@capacitor/core"
import { medirFluidez } from "@/lib/desempenho"

declare global {
  interface Window {
    __aberturaFechada?: boolean
    /** sessão salva ou usou há pouco: a abertura entra direto, sem animação */
    __aberturaRapida?: boolean
    /** quando a abertura apareceu (Date.now) */
    __aberturaInicio?: number
  }
}

/** Tempo para a animação completa terminar (logo, casinha, porta e brilho) antes de dar lugar ao app */
const DURACAO_ANIMACAO = 1600
const CHAVE_VISTO = "aprisco-visto"

/** Marca que a pessoa está usando agora: se sair e voltar logo, a abertura não repete a animação */
function marcarVisto() {
  try {
    localStorage.setItem(CHAVE_VISTO, String(Date.now()))
  } catch {
    /* sem armazenamento */
  }
}

/** No app Android: a abertura nativa sai assim que a do site já está na tela */
export function esconderAberturaNativa() {
  if (!Capacitor.isNativePlatform()) return
  void import("@capacitor/splash-screen").then(({ SplashScreen }) => SplashScreen.hide({ fadeOutDuration: 200 })).catch(() => {})
}

/**
 * Desfaz a abertura do index.html e faz o app surgir por baixo dela.
 * Na primeira vez espera a animação terminar (nada de corte no meio); quando é rápida, sai na hora.
 */
export function fecharAbertura() {
  if (window.__aberturaFechada) return
  window.__aberturaFechada = true
  marcarVisto()
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && marcarVisto())
  window.addEventListener("pagehide", marcarVisto)

  const el = document.getElementById("abertura")
  const raiz = document.getElementById("root")
  const rapida = !!window.__aberturaRapida || !el
  const falta = rapida ? 0 : Math.max(0, DURACAO_ANIMACAO - (Date.now() - (window.__aberturaInicio ?? 0)))

  window.setTimeout(() => {
    document.documentElement.classList.add("aberto")
    esconderAberturaNativa()
    if (!el) return
    // espera um quadro para a primeira tela do app estar pintada por baixo
    requestAnimationFrame(() => {
      if (!rapida) raiz?.classList.add("surgindo")
      el.classList.add("saindo")
      window.setTimeout(() => {
        el.remove()
        raiz?.classList.remove("surgindo")
        medirFluidez()
      }, rapida ? 260 : 650)
    })
  }, falta)
}
