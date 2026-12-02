import { useState } from "react"
import { NavLink, useLocation, useOutlet } from "react-router-dom"
import { AnimatePresence, motion } from "motion/react"
import { CalendarDays, HandHeart, House, QrCode, Smartphone, Users, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"
import { mola, pagina } from "@/lib/motion"
import { useApp, useJanelas } from "@/lib/store"
import { Janelas } from "@/components/janelas/Janelas"

const NAV = [
  { to: "/", rotulo: "Início", icone: House },
  { to: "/criancas", rotulo: "Crianças", icone: Users },
  { to: "/checkin", rotulo: "Check-in", icone: QrCode },
  { to: "/agenda", rotulo: "Agenda", icone: CalendarDays },
  { to: "/financeiro", rotulo: "Financeiro", icone: Wallet },
  { to: "/pais", rotulo: "Área dos pais", icone: Smartphone },
]

function Logo({ compacto }: { compacto?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <motion.div
        whileHover={{ rotate: -6, scale: 1.05 }}
        transition={mola}
        className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25"
      >
        <svg viewBox="0 0 32 32" className="size-6" aria-hidden>
          <path d="M7 24V14.5L16 8l9 6.5V24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M12.5 24v-5h7v5" fill="none" stroke="var(--sun)" strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      </motion.div>
      <div className={cn(compacto && "hidden sm:block")}>
        <div className="font-display text-lg font-extrabold leading-none">Aprisco</div>
        <div className="mt-0.5 text-xs text-muted-foreground">Igreja Batista Esperança</div>
      </div>
    </div>
  )
}

/** Congela o conteúdo da rota que está saindo, para a animação de saída mostrar a tela certa */
function RotaCongelada() {
  const o = useOutlet()
  const [congelada] = useState(o)
  return congelada
}

export function AppShell() {
  const { pathname } = useLocation()
  const presentes = useApp((s) => s.checkins.filter((k) => !k.saida).length)
  const abrirCheckin = useJanelas((s) => s.abrirCheckin)

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[264px_1fr]">
      {/* Barra lateral (computador) */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r bg-sidebar px-4 py-6 md:flex">
        <div className="px-2"><Logo /></div>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, rotulo, icone: Icone }) => (
            <NavLink key={to} to={to} end={to === "/"} className="relative rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {({ isActive }) => (
                <div className={cn("relative flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors", isActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {isActive && <motion.span layoutId="nav-ativo" transition={mola} className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/25" />}
                  <Icone className="relative size-[18px]" />
                  <span className="relative">{rotulo}</span>
                  {to === "/checkin" && presentes > 0 && (
                    <span className={cn("relative ml-auto rounded-full px-2 text-xs font-semibold tabular", isActive ? "bg-white/20" : "bg-success/15 text-success")}>{presentes}</span>
                  )}
                </div>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-warm p-4">
          <HandHeart className="mb-2 size-5 text-sun-foreground dark:text-sun" />
          <div className="text-sm font-semibold">Protótipo em teste</div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Os dados são de exemplo e ficam salvos só neste aparelho.</p>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Topo (celular) */}
        <header className="pt-safe sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl md:hidden">
          <div className="flex h-16 items-center justify-between px-4">
            <Logo />
            <NavLink to="/pais" className="grid size-10 place-items-center rounded-xl border bg-card text-muted-foreground" aria-label="Área dos pais">
              <Smartphone className="size-5" />
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 sm:px-6 md:px-8 md:pb-12 md:pt-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} variants={pagina} initial="inicial" animate="entra" exit="sai">
              <RotaCongelada />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Barra de abas (celular) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-card/90 backdrop-blur-xl md:hidden">
        <div className="grid h-[68px] grid-cols-5 items-center px-2">
          {NAV.filter((n) => n.to !== "/pais").map(({ to, rotulo, icone: Icone }) =>
            to === "/checkin" ? (
              <div key={to} className="flex justify-center">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  transition={mola}
                  onClick={() => abrirCheckin(true)}
                  className="-mt-7 grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/35 ring-4 ring-background"
                  aria-label="Fazer check-in"
                >
                  <QrCode className="size-6" />
                </motion.button>
              </div>
            ) : (
              <NavLink key={to} to={to} end={to === "/"} className="flex justify-center">
                {({ isActive }) => (
                  <motion.div whileTap={{ scale: 0.88 }} className={cn("relative flex flex-col items-center gap-1 px-3 py-1.5 text-[11px] font-semibold", isActive ? "text-primary" : "text-muted-foreground")}>
                    {isActive && <motion.span layoutId="aba-ativa" transition={mola} className="absolute inset-0 rounded-xl bg-primary/10" />}
                    <Icone className="relative size-[22px]" />
                    <span className="relative">{rotulo === "Financeiro" ? "Caixa" : rotulo}</span>
                  </motion.div>
                )}
              </NavLink>
            ),
          )}
        </div>
      </nav>

      <Janelas />
    </div>
  )
}
