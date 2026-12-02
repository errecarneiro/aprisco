import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Capacitor } from "@capacitor/core"
import { QRCodeSVG } from "qrcode.react"
import { create } from "zustand"
import { Check, Download, Monitor, MoreVertical, PlusSquare, Share, ShieldCheck, Smartphone } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { mola } from "@/lib/motion"
import { LogoMarca } from "@/components/Marca"

/* ---------- Ambiente ---------- */
type Aparelho = "android" | "ios" | "computador"

function detectarAparelho(): Aparelho {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return "android"
  // iPadOS se apresenta como Mac, mas tem toque
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios"
  return "computador"
}

/** Já está rodando como app (Android assinado ou instalado pelo navegador)? */
export function rodandoComoApp() {
  return Capacitor.isNativePlatform() || window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true
}

type InfoApk = { versao: string; tamanho: number; data: string } | null

/* O navegador avisa uma única vez que dá para instalar: guardamos o aviso */
type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
const useInstalar = create<{ evento: EventoInstalar | null; instalado: boolean; apk: InfoApk | undefined }>(() => ({ evento: null, instalado: false, apk: undefined }))
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    useInstalar.setState({ evento: e as EventoInstalar })
  })
  window.addEventListener("appinstalled", () => useInstalar.setState({ instalado: true, evento: null }))
}

let buscandoApk: Promise<void> | null = null
function useInfoApk() {
  const apk = useInstalar((s) => s.apk)
  useEffect(() => {
    if (apk !== undefined || buscandoApk) return
    buscandoApk = fetch("/download/app.json", { cache: "no-store" })
      .then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : null))
      .then((j) => useInstalar.setState({ apk: j?.versao ? j : null }))
      .catch(() => useInstalar.setState({ apk: null }))
  }, [apk])
  return apk
}

/* ---------- Botão ---------- */
/**
 * "cartao": cartão com texto (login, menu lateral, área dos pais)
 * "botao": só o botão
 */
export function BaixarApp({ estilo = "cartao", className }: { estilo?: "cartao" | "botao"; className?: string }) {
  const [aberto, setAberto] = useState(false)
  const [aparelho] = useState(detectarAparelho)
  const instalado = useInstalar((s) => s.instalado)
  useInfoApk()
  if (rodandoComoApp() || instalado) return null

  const texto = aparelho === "android" ? "Baixar app para Android" : aparelho === "ios" ? "Instalar no iPhone" : "Baixar o app"

  if (estilo === "botao")
    return (
      <>
        <Button variant="outline" className={cn("rounded-xl", className)} onClick={() => setAberto(true)}><Download /> {texto}</Button>
        <JanelaBaixar aberto={aberto} setAberto={setAberto} aparelho={aparelho} />
      </>
    )

  return (
    <>
      <motion.button
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        transition={mola}
        onClick={() => setAberto(true)}
        className={cn("group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border bg-card p-3 text-left shadow-sm", className)}
      >
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:animate-brilho group-hover:opacity-100 dark:via-white/10" />
        <LogoMarca className="size-11" animar={false} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{texto}</span>
          <span className="block text-xs text-muted-foreground">Abre direto, em tela cheia, e se atualiza sozinho</span>
        </span>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-marca text-white shadow-md shadow-primary/25"><Download className="size-4" /></span>
      </motion.button>
      <JanelaBaixar aberto={aberto} setAberto={setAberto} aparelho={aparelho} />
    </>
  )
}

/* ---------- Janela com as instruções ---------- */
function Passo({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <motion.li initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.08 * n } }} className="flex items-start gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-marca text-xs font-bold text-white">{n}</span>
      <div className="pt-0.5 text-sm">{children}</div>
    </motion.li>
  )
}

function JanelaBaixar({ aberto, setAberto, aparelho }: { aberto: boolean; setAberto: (v: boolean) => void; aparelho: Aparelho }) {
  const evento = useInstalar((s) => s.evento)
  const apk = useInstalar((s) => s.apk)
  const [baixou, setBaixou] = useState(false)
  const instalarNavegador = async () => {
    if (!evento) return
    await evento.prompt()
    const r = await evento.userChoice
    if (r.outcome === "accepted") { useInstalar.setState({ evento: null }); setAberto(false) }
  }
  const mb = apk ? (apk.tamanho / 1024 / 1024).toFixed(1).replace(".", ",") : ""

  return (
    <Dialog open={aberto} onOpenChange={(v) => { setAberto(v); if (!v) setBaixou(false) }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md">
        <div className="relative -mx-6 -mt-6 mb-2 overflow-hidden rounded-t-3xl bg-marca px-6 pb-6 pt-8 text-white">
          <div aria-hidden className="pontilhado absolute inset-0 opacity-60" />
          <motion.div aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-sun/40 blur-2xl" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 6, repeat: Infinity }} />
          <div className="relative flex items-center gap-4">
            <motion.div initial={{ scale: 0.5, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={mola} className="grid size-16 place-items-center rounded-3xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <LogoMarca className="size-12 shadow-none" animar={false} />
            </motion.div>
            <DialogHeader className="text-left">
              <DialogTitle className="font-display text-2xl text-white">App Aprisco</DialogTitle>
              <DialogDescription className="text-white/80">
                {aparelho === "android" ? "Android · assinado digitalmente" : aparelho === "ios" ? "iPhone e iPad" : "Celular e computador"}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {aparelho === "android" && (
          <div className="flex flex-col gap-4">
            {apk ? (
              <>
                <Button asChild size="lg" className="h-12 rounded-2xl text-base" onClick={() => setBaixou(true)}>
                  <a href="/download/aprisco.apk" download="Aprisco.apk"><Download /> Baixar o app ({mb} MB)</a>
                </Button>
                <ol className="flex flex-col gap-3">
                  <Passo n={1}>Toque em <b>Baixar o app</b> e espere terminar.</Passo>
                  <Passo n={2}>Abra o arquivo <b>Aprisco.apk</b> (na notificação ou em Downloads).</Passo>
                  <Passo n={3}>Se o Android pedir, toque em <b>Configurações</b> e ligue <b>Permitir desta fonte</b>. Volte e toque em <b>Instalar</b>.</Passo>
                </ol>
                <AnimatePresence>
                  {baixou && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex items-center gap-2 rounded-xl bg-success/12 px-3 py-2 text-sm text-success">
                      <Check className="size-4" /> Download iniciado. Agora é só abrir o arquivo.
                    </motion.p>
                  )}
                </AnimatePresence>
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
                  Versão {apk.versao}. O app é assinado pela igreja e se atualiza sozinho: você instala uma vez só.
                </p>
              </>
            ) : (
              <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">O app de Android está sendo preparado. Enquanto isso, instale pelo navegador:</p>
            )}
            {evento ? (
              <Button variant="outline" className="rounded-xl" onClick={() => void instalarNavegador()}><Smartphone /> Instalar pelo navegador</Button>
            ) : !apk ? (
              <ol className="flex flex-col gap-3">
                <Passo n={1}>No Chrome, toque nos <b>três pontinhos</b> <MoreVertical className="inline size-4" /> no canto de cima.</Passo>
                <Passo n={2}>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</Passo>
              </ol>
            ) : null}
          </div>
        )}

        {aparelho === "ios" && (
          <div className="flex flex-col gap-4">
            <ol className="flex flex-col gap-3">
              <Passo n={1}>Abra este endereço no <b>Safari</b> (no iPhone só funciona por ele).</Passo>
              <Passo n={2}>Toque em <b>Compartilhar</b> <Share className="inline size-4 text-primary" /> na barra de baixo.</Passo>
              <Passo n={3}>Role e toque em <b>Adicionar à Tela de Início</b> <PlusSquare className="inline size-4 text-primary" />, depois em <b>Adicionar</b>.</Passo>
            </ol>
            <IlustracaoIphone />
            <p className="text-xs text-muted-foreground">O ícone do Aprisco aparece junto com os seus apps e abre em tela cheia. As atualizações chegam sozinhas.</p>
          </div>
        )}

        {aparelho === "computador" && (
          <div className="flex flex-col gap-4">
            {evento && <Button size="lg" className="h-12 rounded-2xl" onClick={() => void instalarNavegador()}><Monitor /> Instalar neste computador</Button>}
            <div className="flex items-center gap-4 rounded-2xl border p-4">
              <div className="rounded-xl bg-white p-2 ring-1 ring-neutral-200"><QRCodeSVG value={window.location.origin} size={108} level="M" /></div>
              <div className="text-sm">
                <div className="font-semibold">No celular</div>
                <p className="text-muted-foreground">Aponte a câmera para o código. No Android, toque em <b>Baixar app</b>; no iPhone, siga os passos do Safari.</p>
              </div>
            </div>
            {apk && (
              <Button asChild variant="outline" className="rounded-xl">
                <a href="/download/aprisco.apk" download="Aprisco.apk"><Download /> Baixar o APK do Android ({mb} MB)</a>
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Desenho simples da barra do Safari com o botão Compartilhar em destaque */
function IlustracaoIphone() {
  return (
    <div className="mx-auto w-full max-w-[260px] rounded-[28px] border-[6px] border-foreground/85 bg-background p-2 shadow-lg">
      <div className="flex h-24 items-center justify-center rounded-2xl bg-muted/60">
        <LogoMarca className="size-10" animar={false} />
      </div>
      <div className="mt-2 flex items-center justify-around rounded-xl bg-muted px-2 py-2 text-muted-foreground">
        <span className="text-lg">‹</span>
        <span className="text-lg">›</span>
        <motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 1.4, repeat: Infinity }} className="grid size-8 place-items-center rounded-lg bg-primary/15 text-primary ring-2 ring-primary/40">
          <Share className="size-4" />
        </motion.span>
        <span className="text-lg">⧉</span>
      </div>
    </div>
  )
}
