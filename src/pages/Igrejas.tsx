import { useState } from "react"
import { motion } from "motion/react"
import { Building2, Check, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useApp } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"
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

export default function Igrejas() {
  const { igrejas, igrejaId, escolherIgreja } = useApp()
  const [nova, setNova] = useState(false)
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Igrejas"
        descricao="Como desenvolvedor, você vê todas as igrejas do sistema."
        acoes={<Button onClick={() => setNova(true)} className="h-11 rounded-2xl px-5"><Plus /> Nova igreja</Button>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {igrejas.map((i, n) => {
          const atual = i.id === igrejaId
          return (
            <motion.button
              key={i.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { ...mola, delay: n * 0.05 } }}
              whileHover={{ y: -3 }}
              onClick={() => void escolherIgreja(i.id)}
              className={cn("flex items-center gap-3 rounded-3xl border bg-card p-4 text-left shadow-sm", atual && "border-primary ring-2 ring-primary/20")}
            >
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Building2 className="size-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{i.nome}</div>
                <div className="truncate text-sm text-muted-foreground">{i.cidade || "Cidade não informada"}</div>
              </div>
              {atual && <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"><Check className="size-3.5" /> Atual</span>}
            </motion.button>
          )
        })}
      </div>
      <NovaIgreja aberta={nova} setAberta={setNova} />
    </div>
  )
}
