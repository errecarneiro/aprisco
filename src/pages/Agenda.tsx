import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, LayoutGrid, List, Columns3, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useEquipe } from "@/lib/store"
import { addDias, hoje, isoData, MESES, MESES_LONGOS } from "@/lib/format"
import { inicioGradeMes, inicioSemana, ocorrenciasEntre, type Ocorrencia } from "@/lib/agenda"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { CabecalhoPagina } from "@/components/comum"
import { corDoTipo, useTiposEvento } from "@/components/agenda/comum"
import { ListaDoDia, VistaLista, VistaMes, VistaSemana } from "@/components/agenda/Vistas"
import { EditorEvento, type AbrirEditor } from "@/components/agenda/EditorEvento"
import { DetalheEvento } from "@/components/agenda/DetalheEvento"

type Vista = "mes" | "semana" | "lista"
const VISTAS: { id: Vista; rotulo: string; icone: React.ReactNode }[] = [
  { id: "mes", rotulo: "Mês", icone: <LayoutGrid className="size-4" /> },
  { id: "semana", rotulo: "Semana", icone: <Columns3 className="size-4" /> },
  { id: "lista", rotulo: "Lista", icone: <List className="size-4" /> },
]
const CHAVE_VISTA = "aprisco-agenda-vista"
const TODOS = "__todos"
const SEM_LOCAL = "__outros"

function lerVista(): Vista {
  try {
    const v = localStorage.getItem(CHAVE_VISTA)
    if (v === "mes" || v === "semana" || v === "lista") return v
  } catch { /* sem armazenamento */ }
  return "mes"
}

export default function Agenda() {
  const { eventos, locais } = useApp()
  const equipe = useEquipe()
  const tipos = useTiposEvento()
  const [vista, setVistaEstado] = useState<Vista>(lerVista)
  const [cursor, setCursor] = useState(hoje)
  const [selecionado, setSelecionado] = useState(() => isoData(hoje()))
  const [tipo, setTipo] = useState<string>(TODOS)
  const [local, setLocal] = useState<string>(TODOS)
  const [editor, setEditor] = useState<AbrirEditor | null>(null)
  const [detalhe, setDetalhe] = useState<Ocorrencia | null>(null)
  const [direcao, setDirecao] = useState(0)

  const setVista = (v: Vista) => {
    setVistaEstado(v)
    try { localStorage.setItem(CHAVE_VISTA, v) } catch { /* sem armazenamento */ }
  }

  // intervalo de datas que a vista mostra
  const [ini, fim] = useMemo((): [Date, Date] => {
    if (vista === "semana") { const s = inicioSemana(cursor); return [s, addDias(s, 6)] }
    if (vista === "lista") {
      const p = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
      const comeco = p < hoje() && cursor.getMonth() === hoje().getMonth() && cursor.getFullYear() === hoje().getFullYear() ? hoje() : p
      return [comeco, addDias(new Date(cursor.getFullYear(), cursor.getMonth() + 3, 1), -1)]
    }
    const g = inicioGradeMes(cursor)
    return [g, addDias(g, 41)]
  }, [vista, cursor])

  const ocorrencias = useMemo(
    () => ocorrenciasEntre(eventos, ini, fim).filter((o) =>
      (tipo === TODOS || o.evento.tipo === tipo) &&
      (local === TODOS || (local === SEM_LOCAL ? !o.evento.localId : o.evento.localId === local))),
    [eventos, ini, fim, tipo, local],
  )

  const mover = (n: -1 | 1) => {
    setDirecao(n)
    setCursor((c) => (vista === "semana" ? addDias(c, n * 7) : new Date(c.getFullYear(), c.getMonth() + n, 1)))
  }
  const irHoje = () => {
    setDirecao(0)
    setCursor(hoje())
    setSelecionado(isoData(hoje()))
  }
  const selecionar = (d: string) => {
    setSelecionado(d)
    const [y, m] = d.split("-").map(Number)
    if (m - 1 !== cursor.getMonth() || y !== cursor.getFullYear()) { setDirecao(d < isoData(cursor) ? -1 : 1); setCursor(new Date(y, m - 1, 1)) }
  }

  const titulo = vista === "semana" ? tituloSemana(inicioSemana(cursor)) : `${MESES_LONGOS[cursor.getMonth()]} de ${cursor.getFullYear()}`
  const criar = equipe ? (data: string, hora?: string) => setEditor({ novo: true, data, hora }) : undefined
  const temOutros = eventos.some((e) => !e.localId && e.local)

  return (
    <div className="flex flex-col gap-5">
      <CabecalhoPagina
        icone={<CalendarDays />}
        titulo="Agenda"
        descricao="Cultos, ensaios, reuniões e eventos da igreja"
        acoes={equipe && <Button onClick={() => setEditor({ novo: true, data: vista === "mes" ? selecionado : isoData(hoje()) })} className="h-11 rounded-2xl px-5"><CalendarPlus /> Novo evento</Button>}
      />

      {/* barra de navegação */}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="h-10 rounded-xl" onClick={irHoje}>Hoje</Button>
        <div className="flex">
          <Button variant="ghost" size="icon" className="size-10 rounded-xl" aria-label="Anterior" onClick={() => mover(-1)}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" className="size-10 rounded-xl" aria-label="Próximo" onClick={() => mover(1)}><ChevronRight /></Button>
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.h2
            key={titulo}
            initial={{ opacity: 0, y: direcao >= 0 ? 10 : -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direcao >= 0 ? -10 : 10 }}
            transition={{ duration: 0.2 }}
            className="mr-auto font-display text-xl font-bold tracking-tight sm:text-2xl"
          >
            {titulo}
          </motion.h2>
        </AnimatePresence>
        <div className="inline-flex gap-1 rounded-2xl bg-muted p-1">
          {VISTAS.map((v) => (
            <button key={v.id} type="button" onClick={() => setVista(v.id)} aria-pressed={vista === v.id} aria-label={v.rotulo} className={cn("relative flex h-8 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors", vista === v.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {vista === v.id && <motion.span layoutId="vista-agenda" transition={mola} className="absolute inset-0 rounded-xl bg-background shadow-sm" />}
              <span className="relative flex items-center gap-1.5">{v.icone}<span className="hidden sm:inline">{v.rotulo}</span></span>
            </button>
          ))}
        </div>
      </div>

      {/* filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="-mx-4 flex flex-1 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          {[TODOS, ...tipos].map((t) => {
            const ativo = tipo === t
            const cor = t === TODOS ? undefined : corDoTipo(tipos, t)
            return (
              <button key={t} type="button" onClick={() => setTipo(t)} className={cn("relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors", ativo ? "text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border hover:text-foreground")}>
                {ativo && <motion.span layoutId="filtro-tipo" transition={mola} className="absolute inset-0 rounded-full bg-primary" style={cor ? { background: cor } : undefined} />}
                {cor && !ativo && <span className="relative size-2 rounded-full" style={{ background: cor }} />}
                <span className="relative">{t === TODOS ? "Todos" : t}</span>
              </button>
            )
          })}
        </div>
        <Select value={local} onValueChange={setLocal}>
          <SelectTrigger className="h-9 w-full rounded-xl sm:w-52"><MapPin className="size-4 text-muted-foreground" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos os locais</SelectItem>
            {locais.map((l) => (
              <SelectItem key={l.id} value={l.id}><span className="size-2 rounded-full" style={{ background: l.cor }} />{l.nome}</SelectItem>
            ))}
            {temOutros && <SelectItem value={SEM_LOCAL}>Outros lugares</SelectItem>}
          </SelectContent>
        </Select>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${vista}-${vista === "semana" ? isoData(inicioSemana(cursor)) : `${cursor.getFullYear()}-${cursor.getMonth()}`}`}
          initial={{ opacity: 0, x: direcao * 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direcao * -24 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {vista === "mes" && (
            <div className="grid gap-5 lg:grid-cols-[1fr_320px] lg:items-start">
              <VistaMes cursor={cursor} ocorrencias={ocorrencias} abrir={setDetalhe} criar={criar} selecionado={selecionado} selecionar={selecionar} />
              <div className="lg:sticky lg:top-6">
                <ListaDoDia data={selecionado} ocorrencias={ocorrencias} abrir={setDetalhe} criar={criar} />
              </div>
            </div>
          )}
          {vista === "semana" && <VistaSemana cursor={cursor} ocorrencias={ocorrencias} abrir={setDetalhe} criar={criar} />}
          {vista === "lista" && <VistaLista ocorrencias={ocorrencias} abrir={setDetalhe} />}
        </motion.div>
      </AnimatePresence>

      <DetalheEvento ocorrencia={detalhe} fechar={() => setDetalhe(null)} editar={(o) => { setDetalhe(null); setEditor({ ocorrencia: o }) }} />
      <EditorEvento abrir={editor} fechar={() => setEditor(null)} />
    </div>
  )
}

function tituloSemana(inicio: Date) {
  const f = addDias(inicio, 6)
  if (inicio.getMonth() === f.getMonth()) return `${inicio.getDate()} – ${f.getDate()} de ${MESES[f.getMonth()]}. de ${f.getFullYear()}`
  return `${inicio.getDate()} de ${MESES[inicio.getMonth()]}. – ${f.getDate()} de ${MESES[f.getMonth()]}. de ${f.getFullYear()}`
}
