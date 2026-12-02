import { useMemo, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowDownLeft, ArrowUpRight, Plus, Scale, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp, useIgrejaAtual } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { brl, fmtDiaMes, hoje, isoData, MESES_LONGOS } from "@/lib/format"
import { mola } from "@/lib/motion"
import { CATEGORIAS_PADRAO, type TipoLancamento } from "@/lib/types"
import { useLeve } from "@/lib/desempenho"
import { cn } from "@/lib/utils"
import { CabecalhoPagina, Cascata, ItemCascata, NumeroAnimado } from "@/components/comum"
import { Campo } from "@/components/janelas/Janelas"

const nomeMes = (m: string) => {
  const [y, mm] = m.split("-").map(Number)
  return `${MESES_LONGOS[mm - 1]} de ${y}`
}

export default function Financeiro() {
  const { lancamentos } = useApp()
  const meses = useMemo(() => [...new Set(lancamentos.map((l) => l.data.slice(0, 7)))].sort().reverse(), [lancamentos])
  const [mes, setMes] = useState(meses[0] ?? isoData(hoje()).slice(0, 7))
  const [filtro, setFiltro] = useState<"todos" | TipoLancamento>("todos")
  const leve = useLeve()
  const [novo, setNovo] = useState(false)

  const doMes = lancamentos.filter((l) => l.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data))
  const entradas = doMes.filter((l) => l.tipo === "entrada").reduce((s, l) => s + l.valor, 0)
  const saidas = doMes.filter((l) => l.tipo === "saida").reduce((s, l) => s + l.valor, 0)
  const lista = filtro === "todos" ? doMes : doMes.filter((l) => l.tipo === filtro)

  const porCategoria = (tipo: TipoLancamento) => {
    const m = new Map<string, number>()
    doMes.filter((l) => l.tipo === tipo).forEach((l) => m.set(l.categoria, (m.get(l.categoria) ?? 0) + l.valor))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }
  const catE = porCategoria("entrada"), catS = porCategoria("saida")
  const maximo = Math.max(1, ...catE.map((c) => c[1]), ...catS.map((c) => c[1]))

  // lista longa ou celular simples: sem reorganização animada (pesa muito)
  const animarLista = !leve && lista.length <= 40
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={<Wallet />}
        titulo="Financeiro"
        descricao="Dízimos, ofertas e despesas"
        acoes={
          <>
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className="h-11 w-[200px] rounded-2xl bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>{meses.map((m) => <SelectItem key={m} value={m}>{nomeMes(m)}</SelectItem>)}</SelectContent>
            </Select>
            <Button onClick={() => setNovo(true)} className="h-11 rounded-2xl px-5"><Plus /> Lançamento</Button>
          </>
        }
      />

      <Cascata key={mes} className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Resumo icone={<ArrowDownLeft />} rotulo="Entradas" valor={entradas} classe="bg-success/12 text-success" />
        <Resumo icone={<ArrowUpRight />} rotulo="Saídas" valor={saidas} classe="bg-destructive/12 text-destructive" />
        <Resumo icone={<Scale />} rotulo="Saldo do mês" valor={entradas - saidas} classe="bg-primary/10 text-primary" destaque />
      </Cascata>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-3xl border bg-card p-3 shadow-sm md:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-3 pt-1">
            <h2 className="text-lg font-bold">Lançamentos</h2>
            <div className="flex rounded-full bg-muted p-1">
              {([["todos", "Todos"], ["entrada", "Entradas"], ["saida", "Saídas"]] as const).map(([v, r]) => (
                <button key={v} onClick={() => setFiltro(v)} className={cn("relative rounded-full px-3 py-1 text-sm font-semibold transition-colors", filtro === v ? "text-foreground" : "text-muted-foreground")}>
                  {filtro === v && <motion.span layoutId="filtro-fin" transition={mola} className="absolute inset-0 rounded-full bg-card shadow-sm" />}
                  <span className="relative">{r}</span>
                </button>
              ))}
            </div>
          </div>
          <ul className="flex flex-col">
            <AnimatePresence initial={true} mode="popLayout">
              {lista.map((l, i) => (
                <motion.li
                  layout={animarLista}
                  key={l.id}
                  initial={animarLista ? { opacity: 0, y: 8 } : false}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.025, 0.3) } }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  className="flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-muted/50"
                >
                  <div className={cn("grid size-10 shrink-0 place-items-center rounded-2xl [&_svg]:size-[18px]", l.tipo === "entrada" ? "bg-success/12 text-success" : "bg-destructive/10 text-destructive")}>
                    {l.tipo === "entrada" ? <ArrowDownLeft /> : <ArrowUpRight />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{l.descricao}</div>
                    <div className="text-xs text-muted-foreground">{fmtDiaMes(l.data)} · {l.categoria}</div>
                  </div>
                  <div className={cn("shrink-0 font-semibold tabular", l.tipo === "entrada" ? "text-success" : "text-foreground")}>
                    {l.tipo === "entrada" ? "+" : "−"} {brl(l.valor)}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
            {lista.length === 0 && <li className="px-2 py-8 text-center text-sm text-muted-foreground">Nada lançado neste mês.</li>}
          </ul>
        </section>

        <section className="flex flex-col gap-5 self-start rounded-3xl border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Para onde vai o dinheiro</h2>
          <Barras titulo="Entradas" dados={catE} maximo={maximo} cor="bg-success" />
          <Barras titulo="Saídas" dados={catS} maximo={maximo} cor="bg-destructive/80" />
        </section>
      </div>

      <NovoLancamento aberto={novo} setAberto={setNovo} aoSalvar={(d) => setMes(d.slice(0, 7))} />
    </div>
  )
}

function Resumo({ icone, rotulo, valor, classe, destaque }: { icone: ReactNode; rotulo: string; valor: number; classe: string; destaque?: boolean }) {
  return (
    <ItemCascata className={cn("flex items-center gap-4 rounded-3xl border p-5 shadow-sm", destaque ? "bg-warm" : "bg-card")}>
      <div className={cn("grid size-12 shrink-0 place-items-center rounded-2xl [&_svg]:size-5", classe)}>{icone}</div>
      <div className="min-w-0">
        <div className="text-sm text-muted-foreground">{rotulo}</div>
        <div className="truncate font-display text-2xl font-extrabold"><NumeroAnimado valor={valor} formato={brl} /></div>
      </div>
    </ItemCascata>
  )
}

function Barras({ titulo, dados, maximo, cor }: { titulo: string; dados: [string, number][]; maximo: number; cor: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{titulo}</div>
      {dados.map(([c, v], i) => (
        <div key={c} className="grid gap-1.5">
          <div className="flex justify-between text-sm"><span>{c}</span><span className="font-medium tabular">{brl(v)}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <motion.div className={cn("h-full rounded-full", cor)} initial={{ width: 0 }} animate={{ width: `${(v / maximo) * 100}%` }} transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease: [0.22, 1, 0.36, 1] }} />
          </div>
        </div>
      ))}
      {dados.length === 0 && <p className="text-sm text-muted-foreground">Nada lançado.</p>}
    </div>
  )
}

function NovoLancamento({ aberto, setAberto, aoSalvar }: { aberto: boolean; setAberto: (v: boolean) => void; aoSalvar: (data: string) => void }) {
  const addLancamento = useApp((s) => s.addLancamento)
  const [tipo, setTipo] = useState<TipoLancamento>("entrada")
  const igreja = useIgrejaAtual()
  const CATEGORIAS: Record<TipoLancamento, string[]> = {
    entrada: igreja?.categorias_entrada?.length ? igreja.categorias_entrada : CATEGORIAS_PADRAO.entrada,
    saida: igreja?.categorias_saida?.length ? igreja.categorias_saida : CATEGORIAS_PADRAO.saida,
  }
  const [categoria, setCategoria] = useState(CATEGORIAS.entrada[0])

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Novo lançamento</DialogTitle>
          <DialogDescription>Registre uma entrada ou uma despesa.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (ev) => {
            ev.preventDefault()
            const f = new FormData(ev.currentTarget)
            const data = String(f.get("data"))
            try {
              await addLancamento({ tipo, categoria, data, descricao: String(f.get("descricao")).trim(), valor: Math.round(Number(f.get("valor")) * 100) / 100 })
              aoSalvar(data)
              setAberto(false)
              toast.success(tipo === "entrada" ? "Entrada registrada" : "Despesa registrada")
            } catch (err) {
              toast.error(mensagemErro(err))
            }
          }}
        >
          <div className="grid grid-cols-2 rounded-2xl bg-muted p-1">
            {(["entrada", "saida"] as const).map((t) => (
              <button type="button" key={t} onClick={() => { setTipo(t); setCategoria(CATEGORIAS[t][0]) }} className={cn("relative rounded-xl py-2 text-sm font-semibold", tipo === t ? (t === "entrada" ? "text-success" : "text-destructive") : "text-muted-foreground")}>
                {tipo === t && <motion.span layoutId="tipo-lanc" transition={mola} className="absolute inset-0 rounded-xl bg-card shadow-sm" />}
                <span className="relative">{t === "entrada" ? "Entrada" : "Saída"}</span>
              </button>
            ))}
          </div>
          <Campo id="descricao" rotulo="Descrição" placeholder={tipo === "entrada" ? "Ex.: Ofertas do culto de domingo" : "Ex.: Conta de luz"} required />
          <div className="grid grid-cols-2 gap-4">
            <Campo id="valor" rotulo="Valor (R$)" type="number" step="0.01" min="0.01" inputMode="decimal" required />
            <Campo id="data" rotulo="Data" type="date" defaultValue={isoData(hoje())} required />
          </div>
          <div className="grid gap-1.5">
            <Label>Categoria</Label>
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIAS[tipo].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" className="rounded-xl">Lançar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
