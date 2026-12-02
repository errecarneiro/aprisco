import { Capacitor } from "@capacitor/core"
import { medirFluidez } from "@/lib/desempenho"

declare global {
  interface Window {
    __aberturaFechada?: boolean
  }
}

/** No app Android: a abertura nativa sai assim que a do site (igual a ela) já está na tela */
export function esconderAberturaNativa() {
  if (!Capacitor.isNativePlatform()) return
  void import("@capacitor/splash-screen").then(({ SplashScreen }) => SplashScreen.hide({ fadeOutDuration: 200 })).catch(() => {})
}

/** Desfaz a abertura do index.html e faz o app surgir por baixo dela */
export function fecharAbertura() {
  if (window.__aberturaFechada) return
  window.__aberturaFechada = true
  const el = document.getElementById("abertura")
  const raiz = document.getElementById("root")
  document.documentElement.classList.add("aberto")
  esconderAberturaNativa()
  if (!el) return
  // espera um quadro para a primeira tela do app estar pintada por baixo
  requestAnimationFrame(() => {
    raiz?.classList.add("surgindo")
    el.classList.add("saindo")
    window.setTimeout(() => {
      el.remove()
      raiz?.classList.remove("surgindo")
      medirFluidez()
    }, 650)
  })
}
