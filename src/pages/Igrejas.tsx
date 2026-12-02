import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Building2, Check, Loader2, Plus, Trash2, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useApp } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { Igreja } from "@/lib/types"
import { CabecalhoPagina } from "@/components/comum"
import { Campo } from "@/components/janelas/Janelas"

export function NovaIgreja({ aberta, setAberta }: { aberta: boolean; setAberta: (v: boolean) => void }) {
  const { criarIgreja, escolherIgreja } = useApp()
  const [salvando, setSalvando] = useState(false)
  return (
    <Dialog open={aberta} onOpenChange={setAberta}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Nova igreja</DialogTitle>
          <DialogDescription>Depois de criar, entre nela e dê acesso ao administrador em Acessos.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            setSalvando(true)
            try {
              const nova = await criarIgreja(String(f.get("ig-nome")).trim(), String(f.get("ig-cidade") ?? "").trim())
              setAberta(false)
              toast.success(`${nova.nome} criada`)
              await escolherIgreja(nova.id)
            } catch (err) {
              toast.error(mensagemErro(err))
            } finally {
              setSalvando(false)
            }
          }}
        >
          <Campo id="ig-nome" rotulo="Nome da igreja" required placeholder="Ex.: Igreja Batista Central" />
          <Campo id="ig-cidade" rotulo="Cidade" placeholder="Ex.: São Paulo - SP" />
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setAberta(false)}>Cancelar</Button>
            <Button type="submit" disabled={salvando} className="rounded-xl">{salvando && <Loader2 className="animate-spin" />} Criar igreja</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type Contagem = { criancas: number; membros: number; eventos: number; lancamentos: number }

function ExcluirIgreja({ igreja, fechar }: { igreja: Igreja | null; fechar: () => void }) {
  const { contarIgreja, excluirIgreja } = useApp()
  const [contagem, setContagem] = useState<Contagem | null>(null)
  const [digitado, setDigitado] = useState("")
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    setContagem(null)
    setDigitado("")
    if (igreja) contarIgreja(igreja.id).then(setContagem, (e) => toast.error(mensagemErro(e)))
  }, [igreja, contarIgreja])

  const confere = !!igreja && digitado.trim().toLowerCase() === igreja.nome.trim().toLowerCase()
  const itens: [number, string, string][] = contagem
    ? [
        [contagem.criancas, "criança", "crianças"],
        [contagem.membros, "pessoa com acesso", "pessoas com acesso"],
        [contagem.eventos, "evento", "eventos"],
        [contagem.lancamentos, "lançamento do financeiro", "lançamentos do financeiro"],
      ]
    : []

  return (
    <Dialog open={!!igreja} onOpenChange={(v) => !v && !excluindo && fechar()}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        {igreja && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl">Excluir {igreja.nome}?</DialogTitle>
              <DialogDescription>Isso apaga a igreja e tudo o que é dela. Não dá para desfazer.</DialogDescription>
            </DialogHeader>
            <div className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/8 p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div className="flex-1">
                <b className="text-destructive">Vai ser apagado para sempre:</b>
                {!contagem ? (
                  <Loader2 className="mt-2 size-4 animate-spin text-muted-foreground" />
                ) : (
                  <ul className="mt-1 list-disc pl-4">
                    {itens.map(([n, um, varios]) => <li key={um}><b className="tabular">{n}</b> {n === 1 ? um : varios}</li>)}
                    <li>check-ins, celebrações, registros e fotos</li>
                  </ul>
                )}
                <p className="mt-2 text-muted-foreground">As contas das pessoas continuam existindo; elas só perdem o acesso a esta igreja.</p>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirmar-nome">Para confirmar, digite o nome da igreja</Label>
              <Input id="confirmar-nome" value={digitado} onChange={(e) => setDigitado(e.target.value)} placeholder={igreja.nome} autoComplete="off" className="h-10 rounded-xl" />
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" className="rounded-xl" disabled={excluindo} onClick={fechar}>Cancelar</Button>
              <Button
                variant="destructive"
                className="rounded-xl"
                disabled={!confere || excluindo || !contagem}
                onClick={async () => {
                  setExcluindo(true)
                  try {
                    await excluirIgreja(igreja.id)
                    toast.success(`${igreja.nome} foi excluída`)
                    fechar()
                  } catch (e) {
                    toast.error(mensagemErro(e))
                  } finally {
                    setExcluindo(false)
                  }
                }}
              >
                {excluindo ? <Loader2 className="animate-spin" /> : <Trash2 />} Excluir para sempre
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function Igrejas() {
  const { igrejas, igrejaId, escolherIgreja } = useApp()
  const [nova, setNova] = useState(false)
  const [excluir, setExcluir] = useState<Igreja | null>(null)
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={<Building2 />}
        titulo="Igrejas"
        descricao="Como desenvolvedor, você vê todas as igrejas do sistema."
        acoes={<Button onClick={() => setNova(true)} className="h-11 rounded-2xl px-5"><Plus /> Nova igreja</Button>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {igrejas.map((i, n) => {
            const atual = i.id === igrejaId
            return (
              <motion.div
                layout
                key={i.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { ...mola, delay: n * 0.05 } }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                whileHover={{ y: -3 }}
                className={cn("flex items-center gap-2 rounded-3xl border bg-card p-2 pr-3 shadow-sm", atual && "border-primary ring-2 ring-primary/20")}
              >
                <button onClick={() => void escolherIgreja(i.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 text-left">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Building2 className="size-5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{i.nome}</div>
                    <div className="truncate text-sm text-muted-foreground">{i.cidade || "Cidade não informada"}</div>
                  </div>
                  {atual && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"><Check className="size-3.5" /> Atual</span>}
                </button>
                <Button size="icon" variant="ghost" className="size-9 shrink-0 rounded-xl text-muted-foreground hover:text-destructive" aria-label={`Excluir ${i.nome}`} onClick={() => setExcluir(i)}>
                  <Trash2 />
                </Button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      <NovaIgreja aberta={nova} setAberta={setNova} />
      <ExcluirIgreja igreja={excluir} fechar={() => setExcluir(null)} />
    </div>
  )
}
