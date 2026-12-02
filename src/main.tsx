import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { Capacitor } from "@capacitor/core"
import App from "./App"

// Segue o tema claro/escuro do aparelho
const escuro = window.matchMedia("(prefers-color-scheme: dark)")
const aplicarTema = () => document.documentElement.classList.toggle("dark", escuro.matches)
aplicarTema()
escuro.addEventListener("change", aplicarTema)

// Dentro do app Android: o botão "voltar" volta uma tela; na primeira tela, fecha o app
if (Capacitor.isNativePlatform()) {
  void import("@capacitor/app").then(({ App: AppNativo }) => {
    void AppNativo.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) window.history.back()
      else void AppNativo.exitApp()
    })
  })
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
