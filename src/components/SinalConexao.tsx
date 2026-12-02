import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { CloudUpload, RefreshCw, Trash2, TriangleAlert, WifiOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useApp } from "@/lib/store"
import { cn } from "@/lib/utils"
import { fmtHora } from "@/lib/format"
import type { OperacaoPendente } from "@/lib/local"

/**
 * Microindicador no topo: sem internet o app continua funcionando com o que está guardado no aparelho,
 * e o que for feito (check-in, saída) fica numa fila que vai sozinha quando a internet voltar.
 */
export function SinalConexao({ className }: { className?: string }) {
  const online = useApp((s) => s.online)
  const fila = useApp((s) => s.fila)
  const [aberto, setAberto] = useState(false)
  const recusados = fila.filter((x) => x.erro).length
  const esperando = fila.length - recusados
  const visivel = !online || fila.length > 0

  const rotulo = recusados ? `${recusados} não enviado${recusados > 1 ? "s" : ""}` : !online ? (esperando ? `Sem internet · ${esperando}` : "Sem internet") : `Enviando ${esperando}…`
  const Icone = recusados ? TriangleAlert : !online ? WifiOff : CloudUpload

  return (
    <>
      <AnimatePresence>
        {visivel && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            onClick={() => setAberto(true)}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold shadow-sm",
              recusados ? "border-destructive/30 bg-destructive/10 text-destructive" : !online ? "border-sun/40 bg-sun/15 text-sun-foreground dark:text-sun" : "border-primary/25 bg-primary/10 text-primary",
              className,
            )}
            aria-label={rotulo}
          >
            <Icone className={cn("size-3.5", online && !recusados && "animate-pulse")} />
            <span className="whitespace-nowrap">{rotulo}</span>
          </motion.button>
        )}
      </AnimatePresence>
      <DetalhesConexao aberto={aberto} setAberto={setAberto} />
    </>
  )
}

const DESCRICAO: Record<OperacaoPendente["tipo"], string> = { checkin: "Check-in", saida: "Saída", saidaManual: "Saída sem código" }

function DetalhesConexao({ aberto, setAberto }: { aberto: boolean; setAberto: (v: boolean) => void }) {
  const { online, fila, criancas, checkins, sincronizar, reenviarPendentes, descartarPendente } = useApp()
  const nomeDe = (op: OperacaoPendente) => {
    const criancaId = op.tipo === "checkin" ? op.criancaId : checkins.find((k) => k.id === op.checkinId)?.criancaId
    return criancas.find((c) => c.id === criancaId)?.nome ?? "Criança"
  }
  const recusados = fila.filter((x) => x.erro)

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            {online ? <CloudUpload className="size-5 text-primary" /> : <WifiOff className="size-5 text-sun-foreground dark:text-sun" />}
            {online ? "Conectado" : "Sem internet agora"}
          </DialogTitle>
          <DialogDescription>
            {online
              ? "O app está falando com o servidor."
              : "Pode continuar usando normalmente: o app mostra o que está guardado no celular, e os check-ins e saídas vão sozinhos quando a internet voltar."}
          </DialogDescription>
        </DialogHeader>

        {fila.length > 0 ? (
          <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {fila.map((op) => (
              <li key={op.id} className={cn("flex items-center gap-3 rounded-2xl border p-3 text-sm", op.erro && "border-destructive/30 bg-destructive/5")}>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{nomeDe(op)}</div>
                  <div className={cn("text-xs", op.erro ? "text-destructive" : "text-muted-foreground")}>
                    {DESCRICAO[op.tipo]} às {fmtHora(op.quando)} · {op.erro ?? "esperando para enviar"}
                  </div>
                </div>
                {op.erro && (
                  <Button size="icon" variant="ghost" className="shrink-0 text-destructive" aria-label="Descartar" onClick={() => void descartarPendente(op.id)}>
                    <Trash2 />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">Nada esperando para enviar.</p>
        )}

        <Button className="h-11 rounded-2xl" onClick={() => void (recusados.length ? reenviarPendentes() : sincronizar())}>
          <RefreshCw /> {recusados.length ? "Tentar enviar de novo" : "Tentar agora"}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
