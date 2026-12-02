import { BrowserRouter, Route, Routes } from "react-router-dom"
import { MotionConfig } from "motion/react"
import { Toaster } from "@/components/ui/sonner"
import { AppShell } from "@/components/layout/AppShell"
import Inicio from "@/pages/Inicio"
import Criancas from "@/pages/Criancas"
import Checkin from "@/pages/Checkin"
import Agenda from "@/pages/Agenda"
import Financeiro from "@/pages/Financeiro"
import Pais from "@/pages/Pais"

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Inicio />} />
            <Route path="criancas" element={<Criancas />} />
            <Route path="checkin" element={<Checkin />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="financeiro" element={<Financeiro />} />
            <Route path="pais" element={<Pais />} />
            <Route path="*" element={<Inicio />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors closeButton />
    </MotionConfig>
  )
}
