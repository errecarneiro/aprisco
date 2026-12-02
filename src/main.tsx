import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { Capacitor } from "@capacitor/core"
import App from "./App"
import { iniciarTema } from "./lib/tema"
import { iniciarDesempenho } from "./lib/desempenho"
import { esconderAberturaNativa } from "./lib/abertura"
import { iniciarAtualizacao } from "./lib/atualizacao"

// Tema claro por padrão; quem quiser escolhe escuro ou automático no menu do perfil
iniciarTema()
// Celular simples? Já começa sem os efeitos pesados
iniciarDesempenho()
// A abertura do site (igual à nativa) já está na tela: a nativa pode sair
esconderAberturaNativa()
// App Android: confirma que esta versão abriu bem e procura a próxima em segundo plano
void iniciarAtualizacao()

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
