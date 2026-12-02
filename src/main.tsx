import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"

// Segue o tema claro/escuro do aparelho
const escuro = window.matchMedia("(prefers-color-scheme: dark)")
const aplicarTema = () => document.documentElement.classList.toggle("dark", escuro.matches)
aplicarTema()
escuro.addEventListener("change", aplicarTema)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
