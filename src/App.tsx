import { useEffect, type ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { MotionConfig, motion } from "motion/react"
import { Toaster } from "@/components/ui/sonner"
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
      <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.4, repeat: Infinity }} className="grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
        <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
          <path d="M7 24V14.5L16 8l9 6.5V24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M12.5 24v-5h7v5" fill="none" stroke="var(--sun)" strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      </motion.div>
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
    </MotionConfig>
  )
}
