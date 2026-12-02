import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { ModoSerie } from "@/lib/store"
import { mola } from "@/lib/motion"
import { cn } from "@/lib/utils"

const ROTULOS: Record<ModoSerie, string> = {
  este: "Este evento",
  seguintes: "Este e os seguintes",
  todos: "Todos os eventos",
}

/** "Este evento / Este e os seguintes / Todos", como no Google Agenda */
export function EscolherModo({ aberto, titulo, modos, ocupado, perigo, aoEscolher, aoCancelar }: {
  aberto: boolean
  titulo: string
  modos: ModoSerie[]
  ocupado?: boolean
  perigo?: boolean
  aoEscolher: (m: ModoSerie) => void
  aoCancelar: () => void
}) {
  const [modo, setModo] = useState<ModoSerie>(modos[0])
  useEffect(() => { if (aberto) setModo(modos[0]) }, [aberto]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && !ocupado && aoCancelar()}>
      <DialogContent className="rounded-3xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{titulo}</DialogTitle>
          <DialogDescription>Esse evento se repete. O que deve mudar?</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" className="flex flex-col gap-1">
          {modos.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={modo === m}
              onClick={() => setModo(m)}
              className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-left text-sm font-medium hover:bg-muted/70"
            >
              <span className={cn("grid size-5 place-items-center rounded-full border-2 transition-colors", modo === m ? "border-primary" : "border-muted-foreground/40")}>
                {modo === m && <motion.span layoutId="modo-serie" transition={mola} className="size-2.5 rounded-full bg-primary" />}
              </span>
              {ROTULOS[m]}
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" className="rounded-xl" onClick={aoCancelar} disabled={ocupado}>Cancelar</Button>
          <Button variant={perigo ? "destructive" : "default"} className="rounded-xl" onClick={() => aoEscolher(modo)} disabled={ocupado}>
            {ocupado && <Loader2 className="animate-spin" />} {perigo ? "Excluir" : "OK"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
