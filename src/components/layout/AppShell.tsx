import { useState } from "react"
import { NavLink, useLocation, useNavigate, useOutlet } from "react-router-dom"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeftRight, Building2, CalendarDays, House, KeyRound, LogOut, QrCode, Settings, Smartphone, Users, Wallet, type LucideIcon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { mola, pagina } from "@/lib/motion"
import { iniciais } from "@/lib/format"
import { useApp, useIgrejaAtual, useJanelas } from "@/lib/store"
import { ROTULO_PAPEL, type Papel } from "@/lib/types"
import { Janelas } from "@/components/janelas/Janelas"

type ItemNav = { to: string; rotulo: string; curto?: string; icone: LucideIcon; papeis: Papel[] }

const TODOS: Papel[] = ["desenvolvedor", "admin", "equipe", "responsavel"]
const EQUIPE: Papel[] = ["desenvolvedor", "admin", "equipe"]
const ADMIN: Papel[] = ["desenvolvedor", "admin"]

const NAV: ItemNav[] = [
  { to: "/", rotulo: "Início", icone: House, papeis: EQUIPE },
  { to: "/criancas", rotulo: "Crianças", icone: Users, papeis: EQUIPE },
  { to: "/checkin", rotulo: "Check-in", icone: QrCode, papeis: EQUIPE },
  { to: "/pais", rotulo: "Meus filhos", icone: Smartphone, papeis: ["responsavel"] },
  { to: "/agenda", rotulo: "Agenda", icone: CalendarDays, papeis: TODOS },
  { to: "/financeiro", rotulo: "Financeiro", curto: "Caixa", icone: Wallet, papeis: ADMIN },
  { to: "/pais", rotulo: "Área dos pais", icone: Smartphone, papeis: EQUIPE },
  { to: "/acessos", rotulo: "Acessos", icone: KeyRound, papeis: ADMIN },
  { to: "/configuracoes", rotulo: "Configurações", icone: Settings, papeis: ADMIN },
  { to: "/igrejas", rotulo: "Igrejas", icone: Building2, papeis: ["desenvolvedor"] },
]

function Logo() {
  const igreja = useIgrejaAtual()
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
      <div className="min-w-0">
        <div className="font-display text-lg font-extrabold leading-none">Aprisco</div>
        <div className="mt-0.5 max-w-[170px] truncate text-xs text-muted-foreground">{igreja?.nome}</div>
      </div>
    </div>
  )
}

function MenuUsuario({ alinhar = "end", completo }: { alinhar?: "start" | "end"; completo?: boolean }) {
  const { perfil, sessao, sair, papel, igrejas, escolherIgreja } = useApp()
  const igreja = useIgrejaAtual()
  const nome = perfil?.nome || sessao?.user.email || ""
  const podeTrocar = igrejas.length > 1 || !!perfil?.desenvolvedor
  const irPara = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("flex items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", completo && "w-full p-2 hover:bg-sidebar-accent")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warm font-display text-sm font-bold">{iniciais(nome)}</span>
        {completo && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{nome}</span>
            <span className="block text-xs text-muted-foreground">{papel && ROTULO_PAPEL[papel]}</span>
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={alinhar} className="w-56 rounded-xl">
        <DropdownMenuLabel>
          <div className="truncate">{nome}</div>
          <div className="truncate text-xs font-normal text-muted-foreground">{sessao?.user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-2 py-1.5 text-xs">
          <div className="text-muted-foreground">Igreja atual</div>
          <div className="truncate font-semibold">{igreja?.nome}</div>
          <div className="text-muted-foreground">{papel && ROTULO_PAPEL[papel]}</div>
        </div>
        {papel && NAV.filter((n) => n.papeis.includes(papel) && ["/acessos", "/configuracoes", "/igrejas"].includes(n.to)).length > 0 && (
          <>
            <DropdownMenuSeparator />
            {NAV.filter((n) => papel && n.papeis.includes(papel) && ["/acessos", "/configuracoes", "/igrejas"].includes(n.to)).map((n) => (
              <DropdownMenuItem key={n.to} onClick={() => irPara(n.to)}>
                <n.icone /> {n.rotulo}
              </DropdownMenuItem>
            ))}
          </>
        )}
        {podeTrocar && (
          <DropdownMenuItem onClick={() => void escolherIgreja(null)}>
            <ArrowLeftRight /> Trocar de igreja
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void sair()} className="text-destructive focus:text-destructive">
          <LogOut /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
  const papel = useApp((s) => s.papel ?? "responsavel")
  const presentes = useApp((s) => s.checkins.filter((k) => !k.saida).length)
  const abrirCheckin = useJanelas((s) => s.abrirCheckin)
  const equipe = papel !== "responsavel"

  const itens = NAV.filter((n) => n.papeis.includes(papel))
  // Barra inferior do celular: no máximo 4 itens + botão central de check-in para a equipe
  const abas = equipe ? itens.filter((n) => ["/", "/criancas", "/agenda", "/financeiro"].includes(n.to)) : itens
  const metade = Math.ceil(abas.length / 2)

  const Aba = ({ to, rotulo, curto, icone: Icone }: ItemNav) => (
    <NavLink key={to} to={to} end={to === "/"} className="flex justify-center">
      {({ isActive }) => (
        <motion.div whileTap={{ scale: 0.88 }} className={cn("relative flex flex-col items-center gap-1 px-3 py-1.5 text-[11px] font-semibold", isActive ? "text-primary" : "text-muted-foreground")}>
          {isActive && <motion.span layoutId="aba-ativa" transition={mola} className="absolute inset-0 rounded-xl bg-primary/10" />}
          <Icone className="relative size-[22px]" />
          <span className="relative">{curto ?? rotulo}</span>
        </motion.div>
      )}
    </NavLink>
  )

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[264px_1fr]">
      {/* Barra lateral (computador) */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r bg-sidebar px-4 py-6 md:flex">
        <div className="px-2"><Logo /></div>
        <nav className="flex flex-col gap-1">
          {itens.map(({ to, rotulo, icone: Icone }) => (
            <NavLink key={to + rotulo} to={to} end={to === "/"} className="relative rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
        <div className="mt-auto border-t pt-4">
          <MenuUsuario alinhar="start" completo />
        </div>
      </aside>

      <div className="min-w-0">
        {/* Topo (celular) */}
        <header className="pt-safe sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl md:hidden">
          <div className="flex h-16 items-center justify-between px-4">
            <Logo />
            <div className="flex items-center gap-2">
              {equipe && (
                <NavLink to="/pais" className="grid size-10 place-items-center rounded-xl border bg-card text-muted-foreground" aria-label="Área dos pais">
                  <Smartphone className="size-5" />
                </NavLink>
              )}
              <MenuUsuario />
            </div>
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
        <div className="grid h-[68px] items-center px-2" style={{ gridTemplateColumns: `repeat(${abas.length + (equipe ? 1 : 0)}, minmax(0, 1fr))` }}>
          {abas.slice(0, equipe ? metade : abas.length).map((a) => <Aba key={a.to} {...a} />)}
          {equipe && (
            <div className="flex justify-center">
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
          )}
          {equipe && abas.slice(metade).map((a) => <Aba key={a.to} {...a} />)}
        </div>
      </nav>

      {equipe && <Janelas />}
    </div>
  )
}
