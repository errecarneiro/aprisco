import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { Capacitor } from "@capacitor/core"
import App from "./App"
import { iniciarTema } from "./lib/tema"

// Tema claro por padrão; quem quiser escolhe escuro ou automático no menu do perfil
iniciarTema()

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
