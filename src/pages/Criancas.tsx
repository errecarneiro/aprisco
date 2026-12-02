import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ChevronRight, Search, UserPlus, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApp, useJanelas } from "@/lib/store"
import { idade, salaPorIdade, SALAS, type Sala } from "@/lib/format"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { AlertaAlergia, AvatarCrianca, CabecalhoPagina, Vazio } from "@/components/comum"

export default function Criancas() {
  const { criancas, checkins } = useApp()
  const { abrirFicha, abrirNovaCrianca } = useJanelas()
  const [busca, setBusca] = useState("")
  const [filtro, setFiltro] = useState<Sala | "Todas">("Todas")

  const presentes = useMemo(() => new Set(checkins.filter((k) => !k.saida).map((k) => k.criancaId)), [checkins])
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return criancas
      .filter((c) => filtro === "Todas" || salaPorIdade(idade(c.nascimento)) === filtro)
      .filter((c) => !q || c.nome.toLowerCase().includes(q) || c.responsaveis.some((r) => r.nome.toLowerCase().includes(q)))
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }, [criancas, busca, filtro])

  const contagem = (s: Sala | "Todas") => (s === "Todas" ? criancas.length : criancas.filter((c) => salaPorIdade(idade(c.nascimento)) === s).length)

  return (
    <div className="flex flex-col gap-5">
      <CabecalhoPagina
        titulo="Crianças"
        descricao={`${criancas.length} crianças cadastradas`}
        acoes={<Button onClick={() => abrirNovaCrianca(true)} className="h-11 rounded-2xl px-5"><UserPlus /> Cadastrar</Button>}
      />

      <div className="relative">
        <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pelo nome da criança ou do responsável" className="h-12 rounded-2xl bg-card pl-11 text-base shadow-sm" />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {(["Todas", ...SALAS] as const).map((s) => (
          <button key={s} onClick={() => setFiltro(s)} className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", filtro === s ? "text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground")}>
            {filtro === s && <motion.span layoutId="filtro-sala" transition={mola} className="absolute inset-0 rounded-full bg-primary" />}
            <span className="relative">{s} <span className="opacity-70 tabular">{contagem(s)}</span></span>
          </button>
        ))}
      </div>

      <motion.div layout className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={true}>
          {lista.map((c, i) => {
            const a = idade(c.nascimento)
            return (
              <motion.button
                layout
                key={c.id}
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { ...mola, delay: Math.min(i * 0.035, 0.35) } }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => abrirFicha(c.id)}
                className="group flex items-center gap-3 rounded-3xl border bg-card p-4 text-left shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative">
                  <AvatarCrianca crianca={c} className="size-12" />
                  {presentes.has(c.id) && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex size-3.5">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-50" />
                      <span className="relative size-3.5 rounded-full bg-success ring-2 ring-card" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.nome}</div>
                  <div className="truncate text-sm text-muted-foreground">{a} {a === 1 ? "ano" : "anos"} · {salaPorIdade(a)}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {presentes.has(c.id) && <span className="rounded-full bg-success/12 px-2 py-0.5 text-xs font-semibold text-success">Na sala</span>}
                    <AlertaAlergia crianca={c} compacto />
                  </div>
                </div>
                <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </motion.button>
            )
          })}
        </AnimatePresence>
      </motion.div>
      {lista.length === 0 && (
        <Vazio icone={<Users className="size-6" />} titulo="Ninguém encontrado" texto="Confira a grafia ou cadastre a criança." acao={<Button variant="outline" className="rounded-xl" onClick={() => abrirNovaCrianca(true)}><UserPlus /> Cadastrar criança</Button>} />
      )}
    </div>
  )
}
