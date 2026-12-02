import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Capacitor } from "@capacitor/core"
import { Download, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { mola } from "@/lib/motion"
import { buscarUltimoLancamento, LINK_APK, megabytes, type Lancamento } from "@/lib/versaoApp"

const CHAVE_ADIADO = "aprisco-atualizacao-adiada"

/**
 * Só dentro do app Android: compara a versão instalada com o último lançamento
 * no GitHub e oferece atualizar (abre o download do APK novo, mesma assinatura).
 */
export function AvisoAtualizacao() {
  const [novo, setNovo] = useState<Lancamento | null>(null)

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let ativo = true
    let remover: (() => void) | undefined

    const verificar = async (forcar = false) => {
      const [{ App }, l] = await Promise.all([import("@capacitor/app"), buscarUltimoLancamento(forcar)])
      if (!ativo || !l?.codigo) return
      const instalado = Number((await App.getInfo()).build) || 0
      let adiado = 0
      try { adiado = Number(localStorage.getItem(CHAVE_ADIADO)) || 0 } catch { /* sem armazenamento */ }
      if (l.codigo > instalado && l.codigo !== adiado) setNovo(l)
    }

    void verificar()
    // ao voltar para o app (ele pode ficar dias aberto em segundo plano)
    void import("@capacitor/app").then(({ App }) =>
      App.addListener("resume", () => void verificar(true)).then((h) => { remover = () => void h.remove() }),
    )
    return () => { ativo = false; remover?.() }
  }, [])

  const atualizar = async () => {
    const { Browser } = await import("@capacitor/browser")
    await Browser.open({ url: LINK_APK })
  }
  const depois = () => {
    try { if (novo) localStorage.setItem(CHAVE_ADIADO, String(novo.codigo)) } catch { /* sem armazenamento */ }
    setNovo(null)
  }

  return (
    <AnimatePresence>
      {novo && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={mola}
          className="pb-safe fixed inset-x-0 bottom-0 z-[60] p-3"
        >
          <div className="vidro relative mx-auto flex max-w-md flex-col gap-3 rounded-3xl border p-4 shadow-xl">
            <button onClick={depois} aria-label="Lembrar depois" className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted">
              <X className="size-4" />
            </button>
            <div className="flex items-center gap-3 pr-8">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-marca text-white shadow-md shadow-primary/30"><Sparkles className="size-5" /></span>
              <div className="min-w-0">
                <div className="font-semibold">Versão {novo.versao} do app disponível</div>
                <div className="text-xs text-muted-foreground">{megabytes(novo.tamanho)} MB · instala por cima, sem perder nada</div>
              </div>
            </div>
            {novo.notas && <p className="line-clamp-3 text-sm text-muted-foreground">{novo.notas.split("\n")[0]}</p>}
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1 rounded-xl" onClick={depois}>Depois</Button>
              <Button className="flex-1 rounded-xl" onClick={() => void atualizar()}><Download /> Atualizar</Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
