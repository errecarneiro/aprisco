import { Suspense } from "react"
import { NavLink, Outlet, useLocation } from "react-router-dom"
import { motion } from "motion/react"
import { ArrowLeftRight, Building2, CalendarDays, CodeXml, House, KeyRound, QrCode, Settings, Smartphone, Users, Wallet, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { mola } from "@/lib/motion"
import { useApp, useIgrejaAtual, useJanelas } from "@/lib/store"
import type { Papel } from "@/lib/types"
import { Janelas } from "@/components/janelas/Janelas"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { BaixarApp } from "@/components/BaixarApp"
import { BotaoConta } from "@/components/PainelConta"
import { SinalConexao } from "@/components/SinalConexao"

type ItemNav = { to: string; rotulo: string; curto?: string; icone: LucideIcon; papeis: Papel[]; grupo?: "gestao" | "dev" }

const TODOS: Papel[] = ["desenvolvedor", "admin", "equipe", "responsavel"]
const EQUIPE: Papel[] = ["desenvolvedor", "admin", "equipe"]
const ADMIN: Papel[] = ["desenvolvedor", "admin"]

const NAV: ItemNav[] = [
  { to: "/", rotulo: "Início", icone: House, papeis: EQUIPE },
  { to: "/criancas", rotulo: "Crianças", icone: Users, papeis: EQUIPE },
  { to: "/checkin", rotulo: "Check-in", icone: QrCode, papeis: EQUIPE },
  { to: "/pais", rotulo: "Meus filhos", icone: Smartphone, papeis: ["responsavel"] },
  { to: "/agenda", rotulo: "Agenda", icone: CalendarDays, papeis: TODOS },
  { to: "/pais", rotulo: "Área dos pais", icone: Smartphone, papeis: EQUIPE },
  { to: "/financeiro", rotulo: "Financeiro", curto: "Caixa", icone: Wallet, papeis: ADMIN, grupo: "gestao" },
  { to: "/acessos", rotulo: "Acessos", icone: KeyRound, papeis: ADMIN, grupo: "gestao" },
  { to: "/configuracoes", rotulo: "Configurações", icone: Settings, papeis: ADMIN, grupo: "gestao" },
  { to: "/igrejas", rotulo: "Igrejas", icone: Building2, papeis: ["desenvolvedor"], grupo: "dev" },
]
/** páginas que no celular ficam no menu do perfil */
const NO_MENU = ["/acessos", "/configuracoes", "/igrejas"]

function Logo() {
  const igreja = useIgrejaAtual()
  return (
    <div className="flex min-w-0 items-center gap-3">
      <LogoMarca className="shrink-0" />
      <div className="min-w-0">
        <div className="font-display text-lg font-extrabold leading-none tracking-tight">Aprisco</div>
        <div className="mt-1 max-w-[170px] truncate text-xs text-muted-foreground">{igreja?.nome}</div>
      </div>
    </div>
  )
}

/** Enquanto a tela ainda está chegando (internet lenta): blocos que pulsam no lugar do conteúdo */
function EsqueletoPagina() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-busy="true" aria-label="Carregando">
      <div className="h-9 w-48 rounded-xl bg-muted" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-3xl bg-muted/80" />)}
      </div>
      <div className="h-64 rounded-3xl bg-muted/60" />
    </div>
  )
}


function ItemLateral({ item: { to, rotulo, icone: Icone }, presentes }: { item: ItemNav; presentes: number }) {
  return (
    <NavLink to={to} end={to === "/"} className="relative rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {({ isActive }) => (
        <motion.div
          whileHover={{ x: isActive ? 0 : 3 }}
          transition={mola}
          className={cn("relative flex items-center gap-3 px-2.5 py-2 text-sm font-medium transition-colors", isActive ? "text-white" : "text-muted-foreground hover:text-foreground")}
        >
          {isActive && <motion.span layoutId="nav-ativo" transition={mola} className="absolute inset-0 rounded-2xl bg-marca shadow-lg shadow-primary/30" />}
          <span className={cn("relative grid size-8 place-items-center rounded-xl transition-colors", isActive ? "bg-white/20" : "bg-muted/80")}>
            <Icone className="size-[17px]" />
          </span>
          <span className="relative">{rotulo}</span>
          {to === "/checkin" && presentes > 0 && (
            <span className={cn("relative ml-auto rounded-full px-2 text-xs font-semibold tabular", isActive ? "bg-white/20" : "bg-success/15 text-success")}>{presentes}</span>
          )}
        </motion.div>
      )}
    </NavLink>
  )
}

function Aba({ to, rotulo, curto, icone: Icone }: ItemNav) {
  return (
    <NavLink to={to} end={to === "/"} className="flex justify-center">
      {({ isActive }) => (
        <motion.div whileTap={{ scale: 0.88 }} className={cn("relative flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] font-semibold transition-colors", isActive ? "text-primary" : "text-muted-foreground")}>
          {isActive && <motion.span layoutId="aba-ativa" transition={mola} className="absolute inset-0 rounded-2xl bg-primary/12" />}
          <motion.span animate={isActive ? { y: -1, scale: 1.08 } : { y: 0, scale: 1 }} transition={mola} className="relative">
            <Icone className="size-[22px]" strokeWidth={isActive ? 2.4 : 2} />
          </motion.span>
          <span className="relative">{curto ?? rotulo}</span>
        </motion.div>
      )}
    </NavLink>
  )
}

/** Área só do desenvolvedor, separada do que a igreja usa */
function SecaoDev({ itens }: { itens: ItemNav[] }) {
  const escolherIgreja = useApp((s) => s.escolherIgreja)
  return (
    <section className="rounded-3xl border border-dashed border-amber-500/35 bg-amber-500/[0.06] p-2">
      <div className="flex items-center gap-1.5 px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
        <CodeXml className="size-3.5" /> Desenvolvedor
      </div>
      <nav className="flex flex-col gap-1">
        {itens.map((n) => <ItemLateral key={n.to} item={n} presentes={0} />)}
        <button
          type="button"
          onClick={() => void escolherIgreja(null)}
          className="flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid size-8 place-items-center rounded-xl bg-muted/80"><ArrowLeftRight className="size-[17px]" /></span>
          Trocar de igreja
        </button>
      </nav>
    </section>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  const papel = useApp((s) => s.papel ?? "responsavel")
  const presentes = useApp((s) => s.checkins.filter((k) => !k.saida).length)
  const abrirCheckin = useJanelas((s) => s.abrirCheckin)
  const equipe = papel !== "responsavel"

  const itens = NAV.filter((n) => n.papeis.includes(papel))
  const diaADia = itens.filter((n) => !n.grupo)
  const gestao = itens.filter((n) => n.grupo === "gestao")
  const dev = itens.filter((n) => n.grupo === "dev")
  // Barra inferior do celular: no máximo 4 itens + botão central de check-in para a equipe
  const abas = equipe ? itens.filter((n) => ["/", "/criancas", "/agenda", "/financeiro"].includes(n.to)) : itens.filter((n) => !NO_MENU.includes(n.to))
  const metade = Math.ceil(abas.length / 2)

  return (
    <div className="relative min-h-dvh md:grid md:grid-cols-[272px_1fr]">
      <FundoVivo />

      {/* Barra lateral (computador) */}
      <aside className="vidro sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r px-4 py-6 md:flex">
        <div className="flex flex-col items-start gap-2 px-2"><Logo /><SinalConexao /></div>
        <nav className="flex flex-col gap-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">Dia a dia</div>
          {diaADia.map((n) => <ItemLateral key={n.to + n.rotulo} item={n} presentes={presentes} />)}
          {gestao.length > 0 && (
            <>
              <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">Gestão</div>
              {gestao.map((n) => <ItemLateral key={n.to + n.rotulo} item={n} presentes={presentes} />)}
            </>
          )}
        </nav>
        {dev.length > 0 && <SecaoDev itens={dev} />}
        <div className="mt-auto flex flex-col gap-3">
          <BaixarApp />
          <div className="border-t pt-3">
            <BotaoConta completo />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Topo (celular) */}
        <header className="pt-safe vidro sticky top-0 z-30 border-b md:hidden">
          <div className="flex h-16 items-center justify-between gap-2 px-4">
            <Logo />
            <div className="flex shrink-0 items-center gap-2">
              <SinalConexao />
              {equipe && (
                <NavLink to="/pais" className="grid size-10 place-items-center rounded-xl border bg-card text-muted-foreground shadow-sm" aria-label="Área dos pais">
                  <Smartphone className="size-5" />
                </NavLink>
              )}
              <BotaoConta />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-36 pt-5 sm:px-6 md:px-8 md:pb-12 md:pt-8">
          {/* A tela nova entra já visível (sem esperar a antiga sumir): nada de instante em branco ao trocar */}
          <Suspense fallback={<EsqueletoPagina />}>
            <motion.div key={pathname} initial={{ opacity: 0.4, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
              <Outlet />
            </motion.div>
          </Suspense>
        </main>
      </div>

      {/* Barra de abas flutuante (celular) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 px-3 pb-3 md:hidden">
        <div className="vidro grid h-[70px] items-center rounded-[28px] border px-1.5 shadow-xl" style={{ gridTemplateColumns: `repeat(${abas.length + (equipe ? 1 : 0)}, minmax(0, 1fr))` }}>
          {abas.slice(0, equipe ? metade : abas.length).map((a) => <Aba key={a.to + a.rotulo} {...a} />)}
          {equipe && (
            <div className="flex justify-center">
              <motion.button
                whileTap={{ scale: 0.88 }}
                whileHover={{ y: -2 }}
                transition={mola}
                onClick={() => abrirCheckin(true)}
                className="relative -mt-9 grid size-[60px] place-items-center rounded-[22px] bg-marca text-white shadow-xl shadow-primary/40 ring-[5px] ring-background"
                aria-label="Fazer check-in"
              >
                <span aria-hidden className="anel-pulso absolute inset-0 rounded-[22px] ring-2 ring-primary/50" />
                <QrCode className="size-6" />
              </motion.button>
            </div>
          )}
          {equipe && abas.slice(metade).map((a) => <Aba key={a.to + a.rotulo} {...a} />)}
        </div>
      </nav>

      {equipe && <Janelas />}
    </div>
  )
}
