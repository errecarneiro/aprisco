import { Suspense, lazy, useEffect, type ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { MotionConfig } from "motion/react"
import { Toaster } from "@/components/ui/sonner"
import { AvisoAtualizacao } from "@/components/AvisoAtualizacao"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { AppShell } from "@/components/layout/AppShell"
import { useApp } from "@/lib/store"
import { fecharAbertura } from "@/lib/abertura"
import type { Papel } from "@/lib/types"

/*
 * Cada tela é um pedaço separado: o celular baixa e processa só o necessário para abrir.
 * As telas de entrada já começam a baixar junto com o login; as outras chegam quando o celular está folgado.
 */
const telas = {
  inicio: () => import("@/pages/Inicio"),
  pais: () => import("@/pages/Pais"),
  entrar: () => import("@/pages/Entrar"),
  criancas: () => import("@/pages/Criancas"),
  checkin: () => import("@/pages/Checkin"),
  agenda: () => import("@/pages/Agenda"),
  financeiro: () => import("@/pages/Financeiro"),
  acessos: () => import("@/pages/Equipe"),
  igrejas: () => import("@/pages/Igrejas"),
  configuracoes: () => import("@/pages/Configuracoes"),
  baixar: () => import("@/pages/Baixar"),
  convite: () => import("@/pages/AbrirConvite"),
}
void telas.inicio()
void telas.pais()
void telas.entrar()

const Inicio = lazy(telas.inicio)
const Pais = lazy(telas.pais)
const Criancas = lazy(telas.criancas)
const Checkin = lazy(telas.checkin)
const Agenda = lazy(telas.agenda)
const Financeiro = lazy(telas.financeiro)
const Acessos = lazy(telas.acessos)
const Igrejas = lazy(telas.igrejas)
const Configuracoes = lazy(telas.configuracoes)
const Entrar = lazy(telas.entrar)
const Baixar = lazy(telas.baixar)
const AbrirConvite = lazy(telas.convite)
const BoasVindas = lazy(() => telas.entrar().then((m) => ({ default: m.BoasVindas })))
const DefinirSenha = lazy(() => telas.entrar().then((m) => ({ default: m.DefinirSenha })))
const SemAcesso = lazy(() => telas.entrar().then((m) => ({ default: m.SemAcesso })))
const EscolherIgreja = lazy(() => telas.entrar().then((m) => ({ default: m.EscolherIgreja })))

/** Baixa as outras telas quando o celular está folgado, para trocar de tela sem esperar */
function baixarRestoQuandoFolgado() {
  const depois = (f: () => void) =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500)
  depois(() => {
    for (const t of Object.values(telas)) void t().catch(() => {})
  })
}

/** Fica dentro do mesmo Suspense da tela: só roda quando a tela já está pronta para aparecer */
function AberturaPronta() {
  useEffect(() => {
    fecharAbertura()
    baixarRestoQuandoFolgado()
  }, [])
  return null
}

const EQUIPE: Papel[] = ["desenvolvedor", "admin", "equipe"]
const ADMIN: Papel[] = ["desenvolvedor", "admin"]

function Permitir({ papeis, children }: { papeis: Papel[]; children: ReactNode }) {
  const papel = useApp((s) => s.papel)
  if (!papel || !papeis.includes(papel)) return <Navigate to={papel === "responsavel" ? "/pais" : "/"} replace />
  return children
}

function Carregando() {
  const online = useApp((s) => s.online)
  return (
    <div className="grid min-h-dvh place-items-center">
      <FundoVivo intenso />
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <span aria-hidden className="anel-pulso absolute inset-0 rounded-3xl bg-primary/30" />
          <LogoMarca className="size-16 rounded-3xl" animar={false} />
        </div>
        <div className="font-display text-xl font-extrabold tracking-tight">Aprisco</div>
        {online ? (
          <div className="h-1 w-28 overflow-hidden rounded-full bg-muted">
            <div className="barra-corre h-full w-1/2 rounded-full bg-marca" />
          </div>
        ) : (
          // só acontece na primeira vez neste aparelho: depois disso o app abre com os dados guardados, mesmo sem internet
          <div className="flex max-w-xs flex-col items-center gap-3 px-6 text-center text-sm text-muted-foreground">
            <p>Sem internet agora. Na primeira vez neste aparelho o Aprisco precisa de internet para baixar os dados da igreja; depois funciona sem.</p>
            <button type="button" onClick={() => window.location.reload()} className="rounded-2xl bg-marca px-5 py-2.5 font-semibold text-white shadow-lg shadow-primary/30">Tentar de novo</button>
          </div>
        )}
      </div>
    </div>
  )
}

function Rotas() {
  const { pronto, sessao, perfil, iniciar } = useApp()
  const { pathname } = useLocation()
  useEffect(() => iniciar(), [iniciar])

  // Página de baixar o app (QR e link do grupo): aberta para qualquer um, sem login
  if (pathname.startsWith("/baixar"))
    return (
      <Suspense fallback={null}>
        <Baixar />
        <AberturaPronta />
      </Suspense>
    )

  // Link do convite (WhatsApp): confere o código e já leva ao primeiro acesso
  if (pathname.startsWith("/convite"))
    return (
      <Suspense fallback={null}>
        <AbrirConvite />
        <AberturaPronta />
      </Suspense>
    )

  // Enquanto não sabe quem é, a abertura do index.html continua na tela
  if (!pronto) return null
  return (
    <Suspense fallback={window.__aberturaFechada ? <Carregando /> : null}>
      {sessao && !perfil ? <Carregando /> : <Tela />}
      <AberturaPronta />
    </Suspense>
  )
}

function Tela() {
  const { sessao, perfil, definirSenha, boasVindas, igrejas, igrejaId, papel } = useApp()
  if (!sessao || !perfil) return <Entrar />
  if (definirSenha) return <DefinirSenha />
  if (boasVindas) return <BoasVindas />
  if (igrejas.length === 0 && !perfil.desenvolvedor) return <SemAcesso />
  if (!igrejaId || !papel) return <EscolherIgreja />

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={papel === "responsavel" ? <Navigate to="/pais" replace /> : <Inicio />} />
        <Route path="criancas" element={<Permitir papeis={EQUIPE}><Criancas /></Permitir>} />
        <Route path="checkin" element={<Permitir papeis={EQUIPE}><Checkin /></Permitir>} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="financeiro" element={<Permitir papeis={ADMIN}><Financeiro /></Permitir>} />
        <Route path="acessos" element={<Permitir papeis={ADMIN}><Acessos /></Permitir>} />
        <Route path="configuracoes" element={<Permitir papeis={ADMIN}><Configuracoes /></Permitir>} />
        <Route path="igrejas" element={<Permitir papeis={["desenvolvedor"]}><Igrejas /></Permitir>} />
        <Route path="pais" element={<Pais />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Rotas />
      </BrowserRouter>
      <Toaster position="top-center" richColors closeButton />
      <AvisoAtualizacao />
    </MotionConfig>
  )
}
