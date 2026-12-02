import { create } from "zustand"

/** Claro é o padrão do Aprisco; cada pessoa pode trocar no menu do perfil */
export type Tema = "claro" | "escuro" | "automatico"

const CHAVE = "aprisco-tema"
const escuroDoAparelho = window.matchMedia("(prefers-color-scheme: dark)")

function lerTema(): Tema {
  try {
    const t = localStorage.getItem(CHAVE)
    if (t === "claro" || t === "escuro" || t === "automatico") return t
  } catch { /* sem armazenamento */ }
  return "claro"
}

function aplicar(t: Tema) {
  const escuro = t === "escuro" || (t === "automatico" && escuroDoAparelho.matches)
  document.documentElement.classList.toggle("dark", escuro)
}

export const useTema = create<{ tema: Tema; definir: (t: Tema) => void }>((set) => ({
  tema: lerTema(),
  definir: (t) => {
    try { localStorage.setItem(CHAVE, t) } catch { /* sem armazenamento */ }
    aplicar(t)
    set({ tema: t })
  },
}))

export function iniciarTema() {
  aplicar(useTema.getState().tema)
  escuroDoAparelho.addEventListener("change", () => aplicar(useTema.getState().tema))
}
