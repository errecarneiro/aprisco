import { useState } from "react"
import { NavLink, useLocation, useNavigate, useOutlet } from "react-router-dom"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeftRight, Building2, CalendarDays, CircleUserRound, CodeXml, House, KeyRound, LogOut, Monitor, Moon, QrCode, Settings, Smartphone, Sun, Users, Wallet, type LucideIcon } from "lucide-react"
import { useTema, type Tema } from "@/lib/tema"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { mola, pagina } from "@/lib/motion"
import { iniciais } from "@/lib/format"
import { useApp, useIgrejaAtual, useJanelas } from "@/lib/store"
import { ROTULO_PAPEL, type Papel } from "@/lib/types"
import { Janelas } from "@/components/janelas/Janelas"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { BaixarApp } from "@/components/BaixarApp"
import { JanelaMeuPerfil } from "@/components/MeuPerfil"
import { contatoDe } from "@/lib/contato"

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
    <div className="flex items-center gap-3">
      <LogoMarca />
      <div className="min-w-0">
        <div className="font-display text-lg font-extrabold leading-none tracking-tight">Aprisco</div>
        <div className="mt-1 max-w-[170px] truncate text-xs text-muted-foreground">{igreja?.nome}</div>
      </div>
    </div>
  )
}

function MenuUsuario({ alinhar = "end", completo }: { alinhar?: "start" | "end"; completo?: boolean }) {
  const { perfil, sessao, sair, papel, igrejas, escolherIgreja, fotos } = useApp()
  const igreja = useIgrejaAtual()
  const [editarPerfil, setEditarPerfil] = useState(false)
  const login = contatoDe(sessao?.user.email)
  const nome = perfil?.nome || login
  const urlFoto = perfil?.foto ? fotos[perfil.foto] : undefined
  const podeTrocar = igrejas.length > 1 || !!perfil?.desenvolvedor
  const irPara = useNavigate()
  const noMenu = papel ? NAV.filter((n) => n.papeis.includes(papel) && NO_MENU.includes(n.to)) : []
  const paginas = noMenu.filter((n) => n.grupo !== "dev")
  const paginasDev = noMenu.filter((n) => n.grupo === "dev")
  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("flex items-center gap-3 rounded-2xl text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", completo && "w-full p-2 hover:bg-muted/70")}>
        <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-marca-quente font-display text-sm font-bold text-white shadow-md shadow-sun/30">
          {iniciais(nome)}
          {urlFoto && <img src={urlFoto} alt="" className="absolute inset-0 size-full object-cover" />}
        </span>
        {completo && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{nome}</span>
            <span className="block text-xs text-muted-foreground">{papel && ROTULO_PAPEL[papel]}</span>
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={alinhar} className="w-60 rounded-2xl p-1.5">
        <DropdownMenuLabel>
          <div className="truncate">{nome}</div>
          <div className="truncate text-xs font-normal text-muted-foreground">{login}</div>
        </DropdownMenuLabel>
        <DropdownMenuItem className="rounded-lg" onClick={() => setEditarPerfil(true)}>
          <CircleUserRound /> Meu perfil e foto
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="mx-1 my-1 rounded-xl bg-muted/70 px-2.5 py-2 text-xs">
          <div className="text-muted-foreground">Igreja atual</div>
          <div className="truncate font-semibold">{igreja?.nome}</div>
          <div className="text-muted-foreground">{papel && ROTULO_PAPEL[papel]}</div>
        </div>
        {paginas.length > 0 && <DropdownMenuSeparator />}
        {paginas.map((n) => (
          <DropdownMenuItem key={n.to} className="rounded-lg" onClick={() => irPara(n.to)}>
            <n.icone /> {n.rotulo}
          </DropdownMenuItem>
        ))}
        {podeTrocar && !perfil?.desenvolvedor && (
          <DropdownMenuItem className="rounded-lg" onClick={() => void escolherIgreja(null)}>
            <ArrowLeftRight /> Trocar de igreja
          </DropdownMenuItem>
        )}
        {perfil?.desenvolvedor && (
          <>
            <DropdownMenuSeparator />
            <div className="flex items-center gap-1.5 px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300"><CodeXml className="size-3.5" /> Desenvolvedor</div>
            {paginasDev.map((n) => (
              <DropdownMenuItem key={n.to} className="rounded-lg" onClick={() => irPara(n.to)}>
                <n.icone /> {n.rotulo}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem className="rounded-lg" onClick={() => void escolherIgreja(null)}>
              <ArrowLeftRight /> Trocar de igreja
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <EscolherTema />
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void sair()} className="rounded-lg text-destructive focus:text-destructive">
          <LogOut /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <JanelaMeuPerfil aberta={editarPerfil} setAberta={setEditarPerfil} />
    </>
  )
}

const TEMAS: { id: Tema; rotulo: string; icone: LucideIcon }[] = [
  { id: "claro", rotulo: "Claro", icone: Sun },
  { id: "escuro", rotulo: "Escuro", icone: Moon },
  { id: "automatico", rotulo: "Auto", icone: Monitor },
]

/** Claro, escuro ou igual ao aparelho */
function EscolherTema() {
  const { tema, definir } = useTema()
  return (
    <div className="px-1 py-1">
      <div className="px-1.5 pb-1.5 text-xs text-muted-foreground">Aparência</div>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {TEMAS.map(({ id, rotulo, icone: Icone }) => (
          <button
            key={id}
            type="button"
            onClick={() => definir(id)}
            className={cn("relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition-colors", tema === id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {tema === id && <motion.span layoutId="tema-ativo" transition={mola} className="absolute inset-0 rounded-lg bg-background shadow-sm" />}
            <Icone className="relative size-4" />
            <span className="relative">{rotulo}</span>
          </button>
        ))}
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
        <div className="px-2"><Logo /></div>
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
            <MenuUsuario alinhar="start" completo />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Topo (celular) */}
        <header className="pt-safe vidro sticky top-0 z-30 border-b md:hidden">
          <div className="flex h-16 items-center justify-between px-4">
            <Logo />
            <div className="flex items-center gap-2">
              {equipe && (
                <NavLink to="/pais" className="grid size-10 place-items-center rounded-xl border bg-card text-muted-foreground shadow-sm" aria-label="Área dos pais">
                  <Smartphone className="size-5" />
                </NavLink>
              )}
              <MenuUsuario />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-36 pt-5 sm:px-6 md:px-8 md:pb-12 md:pt-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} variants={pagina} initial="inicial" animate="entra" exit="sai">
              <RotaCongelada />
            </motion.div>
          </AnimatePresence>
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
                <motion.span aria-hidden className="absolute inset-0 rounded-[22px] ring-2 ring-primary/50" animate={{ scale: [1, 1.35], opacity: [0.7, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }} />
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
