import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Capacitor } from "@capacitor/core"
import { Check, Download, LoaderCircle, RefreshCw, ShieldCheck, Sparkles, ToggleRight, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { mola } from "@/lib/motion"
import { buscarUltimoLancamento, LINK_APK, megabytes, type Lancamento } from "@/lib/versaoApp"
import { atualizaPorDentro, Instalador } from "@/lib/instalador"

const CHAVE_ADIADO = "aprisco-atualizacao-adiada"

type Fase =
  | { tipo: "oferta" }
  | { tipo: "baixando"; fracao: number | null }
  | { tipo: "permissao" }
  | { tipo: "instalando" }
  | { tipo: "erro"; mensagem: string }

/**
 * Só dentro do app Android, e só quando sai um APK novo (algo nativo mudou; as telas se atualizam sozinhas).
 * Baixa ali mesmo, com progresso, confere a assinatura e abre a instalação do Android: sem navegador.
 */
export function AvisoAtualizacao() {
  const [novo, setNovo] = useState<Lancamento | null>(null)
  const [fase, setFase] = useState<Fase>({ tipo: "oferta" })
  const aguardandoPermissao = useRef(false)

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let ativo = true
    const remover: (() => void)[] = []

    const verificar = async (forcar = false) => {
      const [{ App }, l] = await Promise.all([import("@capacitor/app"), buscarUltimoLancamento(forcar)])
      if (!ativo || !l?.codigo) return
      const instalado = Number((await App.getInfo()).build) || 0
      let adiado = 0
      try { adiado = Number(localStorage.getItem(CHAVE_ADIADO)) || 0 } catch { /* sem armazenamento */ }
      if (l.codigo > instalado && l.codigo !== adiado) setNovo(l)
    }

    void verificar()
    void import("@capacitor/app").then(({ App }) =>
      App.addListener("resume", () => {
        // voltou da tela "Permitir desta fonte": segue para a instalação sozinho
        if (aguardandoPermissao.current) {
          aguardandoPermissao.current = false
          void instalar()
        } else void verificar(true)
      }).then((h) => remover.push(() => void h.remove())),
    )
    if (atualizaPorDentro())
      void Instalador.addListener("progresso", ({ baixado, total }) => setFase({ tipo: "baixando", fracao: total > 0 ? baixado / total : null })).then((h) => remover.push(() => void h.remove()))
    return () => { ativo = false; remover.forEach((f) => f()) }
  }, [])

  async function instalar() {
    try {
      const { precisaPermissao } = await Instalador.instalar()
      if (precisaPermissao) {
        aguardandoPermissao.current = true
        setFase({ tipo: "permissao" })
      } else setFase({ tipo: "instalando" })
    } catch (e) {
      setFase({ tipo: "erro", mensagem: e instanceof Error ? e.message : "Não foi possível instalar." })
    }
  }

  const atualizar = async () => {
    if (!atualizaPorDentro()) {
      // app antigo, de antes desta parte existir: baixa pelo navegador (só desta vez)
      const { Browser } = await import("@capacitor/browser")
      await Browser.open({ url: LINK_APK })
      return
    }
    setFase({ tipo: "baixando", fracao: 0 })
    try {
      await Instalador.baixar({ url: LINK_APK })
      await instalar()
    } catch (e) {
      setFase({ tipo: "erro", mensagem: e instanceof Error ? e.message : "Não foi possível baixar." })
    }
  }
  const depois = () => {
    try { if (novo) localStorage.setItem(CHAVE_ADIADO, String(novo.codigo)) } catch { /* sem armazenamento */ }
    setNovo(null)
  }
  const ocupado = fase.tipo === "baixando"

  return (
    <AnimatePresence>
      {novo && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={mola}
          className="pb-safe fixed inset-x-0 bottom-0 z-[60] p-3"
          role="dialog"
          aria-label="Atualização do app"
        >
          <div className="vidro relative mx-auto flex max-w-md flex-col gap-3 rounded-3xl border p-4 shadow-xl">
            {!ocupado && (
              <button onClick={depois} aria-label="Lembrar depois" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                <X className="size-4" />
              </button>
            )}
            <div className="flex items-center gap-3 pr-8">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-marca text-white shadow-md shadow-primary/30">
                {fase.tipo === "instalando" ? <Check className="size-5" /> : ocupado ? <LoaderCircle className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
              </span>
              <div className="min-w-0">
                <div className="font-semibold">
                  {fase.tipo === "baixando" ? "Baixando a atualização…" : fase.tipo === "permissao" ? "Falta uma permissão" : fase.tipo === "instalando" ? "Toque em Atualizar" : `Versão ${novo.versao} do app disponível`}
                </div>
                <div className="text-xs text-muted-foreground">
                  {fase.tipo === "baixando"
                    ? fase.fracao != null ? `${Math.round(fase.fracao * 100)}% de ${megabytes(novo.tamanho)} MB` : `${megabytes(novo.tamanho)} MB`
                    : fase.tipo === "instalando" ? "Na janela do Android que abriu. Seus dados continuam aqui." : `${megabytes(novo.tamanho)} MB · instala por cima, sem perder nada`}
                </div>
              </div>
            </div>

            {fase.tipo === "baixando" && (
              <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fase.fracao != null ? Math.round(fase.fracao * 100) : undefined}>
                {fase.fracao != null
                  ? <motion.div className="h-full rounded-full bg-marca" animate={{ width: `${Math.max(4, fase.fracao * 100)}%` }} transition={{ duration: 0.2 }} />
                  : <div className="barra-corre h-full w-1/2 rounded-full bg-marca" />}
              </div>
            )}

            {fase.tipo === "permissao" && (
              <p className="flex items-start gap-2 rounded-2xl bg-sun/15 p-3 text-sm">
                <ToggleRight className="mt-0.5 size-5 shrink-0 text-sun-foreground dark:text-sun" />
                <span>Na tela que abriu, ligue <b>Permitir desta fonte</b> e volte para o Aprisco. A instalação continua sozinha.</span>
              </p>
            )}

            {fase.tipo === "erro" && <p className="rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">{fase.mensagem}</p>}

            {fase.tipo === "oferta" && novo.notas && <p className="line-clamp-3 text-sm text-muted-foreground">{novo.notas.split("\n")[0]}</p>}

            {fase.tipo === "oferta" && (
              <div className="flex gap-2">
                <Button variant="ghost" className="h-11 flex-1 rounded-xl" onClick={depois}>Depois</Button>
                <Button className="h-11 flex-1 rounded-xl" onClick={() => void atualizar()}><Download /> Atualizar</Button>
              </div>
            )}
            {(fase.tipo === "erro" || fase.tipo === "instalando" || fase.tipo === "permissao") && (
              <Button variant={fase.tipo === "erro" ? "default" : "outline"} className="h-11 rounded-xl" onClick={() => void (fase.tipo === "erro" ? atualizar() : instalar())}>
                <RefreshCw /> {fase.tipo === "erro" ? "Tentar de novo" : fase.tipo === "permissao" ? "Já liguei, continuar" : "Abrir a instalação de novo"}
              </Button>
            )}
            {fase.tipo !== "oferta" && fase.tipo !== "erro" && (
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="size-3.5 text-success" /> Conferido: é o Aprisco, assinado pela igreja.</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
