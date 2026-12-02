import type { CSSProperties } from "react"
import { motion } from "motion/react"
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
      <span aria-hidden className="absolute -right-1/3 -top-1/3 size-full rounded-full" style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--sun) 55%, transparent), transparent)" }} />
      <svg viewBox="0 0 32 32" className="relative size-[62%]" aria-hidden>
        <path d="M7 24V14.5L16 8l9 6.5V24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12.5 24v-5h7v5" fill="none" stroke="var(--sun)" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    </motion.div>
  )
}

/**
 * Brilho decorativo: um degradê redondo (sem blur, que pesa muito no celular).
 * "respirar" pulsa devagar por CSS, que a placa de vídeo faz sozinha; no modo leve fica parado.
 */
export function Luz({ className, cor, forca = 35, respirar = false, duracao }: { className?: string; cor: string; forca?: number; respirar?: boolean; duracao?: number }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute rounded-full", respirar && "luz-respira", className)}
      style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${cor} ${forca}%, transparent), transparent)`, "--duracao": duracao ? `${duracao}s` : undefined } as CSSProperties}
    />
  )
}

/** Luzes suaves que se movem devagar atrás do conteúdo */
export function FundoVivo({ intenso = false }: { intenso?: boolean }) {
  const bolhas = [
    { cls: "-left-48 -top-48 size-[40rem]", cor: "var(--primary)", forca: 22, dx: "60px", dy: "40px", d: 18 },
    { cls: "-right-40 top-1/4 size-[36rem]", cor: "var(--sun)", forca: 28, dx: "-50px", dy: "60px", d: 22 },
    { cls: "-bottom-56 left-1/4 size-[38rem]", cor: "oklch(0.7 0.2 320)", forca: 16, dx: "50px", dy: "-40px", d: 26 },
  ]
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", !intenso && "opacity-60")}>
      {bolhas.map((b, i) => (
        <span
          key={i}
          className={cn("luz-fundo", b.cls)}
          style={{ "--cor": `color-mix(in oklab, ${b.cor} ${b.forca}%, transparent)`, "--dx": b.dx, "--dy": b.dy, "--duracao": `${b.d}s` } as CSSProperties}
        />
      ))}
    </div>
  )
}
