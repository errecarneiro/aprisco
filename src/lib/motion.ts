import type { Transition, Variants } from "motion/react"

export const mola: Transition = { type: "spring", stiffness: 380, damping: 32, mass: 0.8 }
export const suave: Transition = { duration: 0.45, ease: [0.22, 1, 0.36, 1] }

/** Contêiner que faz os filhos entrarem em cascata */
export const cascata: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.055, delayChildren: 0.04 } },
}

/** Item que sobe e aparece */
export const sobe: Variants = {
  oculto: { opacity: 0, y: 14 },
  visivel: { opacity: 1, y: 0, transition: suave },
}

export const pagina: Variants = {
  inicial: { opacity: 0, y: 10 },
  entra: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
  sai: { opacity: 0, y: -6, transition: { duration: 0.15 } },
}
