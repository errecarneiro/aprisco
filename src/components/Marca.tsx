import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { mola } from "@/lib/motion"

/** Ícone do Aprisco: casa branca com porta âmbar sobre o degradê da marca */
export function LogoMarca({ className, animar = true }: { className?: string; animar?: boolean }) {
  return (
    <motion.div
      whileHover={animar ? { rotate: -6, scale: 1.06 } : undefined}
      transition={mola}
      className={cn("relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-marca text-white shadow-lg shadow-primary/30", className)}
    >
      <span aria-hidden className="absolute -right-1/4 -top-1/4 size-3/4 rounded-full bg-sun/40 blur-md" />
      <svg viewBox="0 0 32 32" className="relative size-[62%]" aria-hidden>
        <path d="M7 24V14.5L16 8l9 6.5V24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12.5 24v-5h7v5" fill="none" stroke="var(--sun)" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    </motion.div>
  )
}

/** Luzes suaves que se movem devagar atrás do conteúdo */
export function FundoVivo({ intenso = false }: { intenso?: boolean }) {
  const parado = useReducedMotion()
  const bolhas = [
    { cls: "-left-32 -top-32 size-[28rem] bg-primary/20", x: [0, 40, 0], y: [0, 30, 0], d: 18 },
    { cls: "-right-24 top-1/3 size-[24rem] bg-sun/25", x: [0, -30, 0], y: [0, 40, 0], d: 22 },
    { cls: "bottom-[-10rem] left-1/3 size-[26rem] bg-fuchsia-400/15", x: [0, 30, 0], y: [0, -30, 0], d: 26 },
  ]
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {bolhas.map((b, i) => (
        <motion.div
          key={i}
          className={cn("absolute rounded-full blur-3xl", b.cls, !intenso && "opacity-60")}
          animate={parado ? undefined : { x: b.x, y: b.y }}
          transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  )
}
