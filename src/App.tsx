import { useEffect, type ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { MotionConfig, motion } from "motion/react"
import { Toaster } from "@/components/ui/sonner"
import { AvisoAtualizacao } from "@/components/AvisoAtualizacao"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { AppShell } from "@/components/layout/AppShell"
import { useApp } from "@/lib/store"
import type { Papel } from "@/lib/types"
import Inicio from "@/pages/Inicio"
import Criancas from "@/pages/Criancas"
import Checkin from "@/pages/Checkin"
import Agenda from "@/pages/Agenda"
import Financeiro from "@/pages/Financeiro"
import Pais from "@/pages/Pais"
import Acessos from "@/pages/Equipe"
import Igrejas from "@/pages/Igrejas"
import Configuracoes from "@/pages/Configuracoes"
import Entrar, { DefinirSenha, EscolherIgreja, SemAcesso } from "@/pages/Entrar"

const EQUIPE: Papel[] = ["desenvolvedor", "admin", "equipe"]
const ADMIN: Papel[] = ["desenvolvedor", "admin"]

function Permitir({ papeis, children }: { papeis: Papel[]; children: ReactNode }) {
  const papel = useApp((s) => s.papel)
  if (!papel || !papeis.includes(papel)) return <Navigate to={papel === "responsavel" ? "/pais" : "/"} replace />
  return children
}

function Carregando() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <FundoVivo intenso />
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <motion.span aria-hidden className="absolute inset-0 rounded-3xl bg-primary/40" animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }} />
          <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
            <LogoMarca className="size-16 rounded-3xl" animar={false} />
          </motion.div>
        </div>
        <div className="font-display text-xl font-extrabold tracking-tight">Aprisco</div>
        <div className="h-1 w-28 overflow-hidden rounded-full bg-muted">
          <motion.div className="h-full w-1/2 rounded-full bg-marca" animate={{ x: ["-100%", "200%"] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }} />
        </div>
      </div>
    </div>
  )
}

function Rotas() {
  const { pronto, sessao, perfil, definirSenha, igrejas, igrejaId, papel, iniciar } = useApp()
  useEffect(() => iniciar(), [iniciar])

  if (!pronto) return <Carregando />
  if (!sessao) return <Entrar />
  if (!perfil) return <Carregando />
  if (definirSenha) return <DefinirSenha />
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
