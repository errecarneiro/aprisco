import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Capacitor } from "@capacitor/core"
import { QRCodeSVG } from "qrcode.react"
import { Check, Download, ShieldCheck } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { mola } from "@/lib/motion"
import { LogoMarca } from "@/components/Marca"
import { buscarUltimoLancamento, LINK_APK, megabytes, type Lancamento } from "@/lib/versaoApp"

type Aparelho = "android" | "ios" | "computador"

function detectarAparelho(): Aparelho {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return "android"
  // iPadOS se apresenta como Mac, mas tem toque
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios"
  return "computador"
}

/** Dentro do app Android não faz sentido oferecer o download */
export const rodandoNoApp = () => Capacitor.isNativePlatform()

function useLancamento() {
  const [l, setL] = useState<Lancamento | null | undefined>(undefined)
  useEffect(() => { void buscarUltimoLancamento().then(setL) }, [])
  return l
}

/**
 * "cartao": cartão com texto (login, menu lateral, área dos pais)
 * "botao": só o botão
 */
export function BaixarApp({ estilo = "cartao", className }: { estilo?: "cartao" | "botao"; className?: string }) {
  const [aberto, setAberto] = useState(false)
  const [aparelho] = useState(detectarAparelho)
  // o app existe só para Android: no iPhone, o Aprisco é usado pelo navegador
  if (rodandoNoApp() || aparelho === "ios") return null

  const texto = aparelho === "android" ? "Baixar o app" : "App para Android"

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
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-0 group-hover:animate-brilho group-hover:opacity-100 dark:via-white/10" />
        <LogoMarca className="size-11" animar={false} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{texto}</span>
          <span className="block text-xs text-muted-foreground">{aparelho === "android" ? "Assinado, sempre na versão mais nova" : "Aponte o celular para o QR e instale"}</span>
        </span>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-marca text-white shadow-md shadow-primary/25"><Download className="size-4" /></span>
      </motion.button>
      <JanelaBaixar aberto={aberto} setAberto={setAberto} aparelho={aparelho} />
    </>
  )
}

function Passo({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <motion.li initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.08 * n } }} className="flex items-start gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-marca text-xs font-bold text-white">{n}</span>
      <div className="pt-0.5 text-sm">{children}</div>
    </motion.li>
  )
}

function JanelaBaixar({ aberto, setAberto, aparelho }: { aberto: boolean; setAberto: (v: boolean) => void; aparelho: Aparelho }) {
  const lancamento = useLancamento()
  const [baixou, setBaixou] = useState(false)
  const info = lancamento ? `Versão ${lancamento.versao} · ${megabytes(lancamento.tamanho)} MB` : "Android · assinado digitalmente"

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
              <DialogDescription className="text-white/80">{info}</DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {lancamento === null && (
          <p className="rounded-xl bg-warning/12 p-3 text-sm">O app está sendo preparado e ainda não tem versão publicada. Tente de novo em alguns minutos.</p>
        )}

        {aparelho === "android" ? (
          <div className="flex flex-col gap-4">
            <Button asChild size="lg" className="h-12 rounded-2xl text-base" onClick={() => setBaixou(true)}>
              <a href={LINK_APK}><Download /> Baixar o app</a>
            </Button>
            <ol className="flex flex-col gap-3">
              <Passo n={1}>Toque em <b>Baixar o app</b> e espere terminar.</Passo>
              <Passo n={2}>Abra o arquivo <b>aprisco.apk</b> (na notificação ou em Downloads).</Passo>
              <Passo n={3}>Se o Android pedir, toque em <b>Configurações</b> e ligue <b>Permitir desta fonte</b>. Volte e toque em <b>Instalar</b>.</Passo>
            </ol>
            <AnimatePresence>
              {baixou && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex items-center gap-2 rounded-xl bg-success/12 px-3 py-2 text-sm text-success">
                  <Check className="size-4" /> Download iniciado. Agora é só abrir o arquivo.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4 rounded-2xl border p-4">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={mola} className="shrink-0 rounded-xl bg-white p-2 ring-1 ring-neutral-200">
                <QRCodeSVG value={LINK_APK} size={128} level="M" />
              </motion.div>
              <div className="text-sm">
                <div className="font-semibold">Aponte a câmera do Android</div>
                <p className="text-muted-foreground">O código baixa direto a versão mais nova do app. Depois é só abrir o arquivo e tocar em <b>Instalar</b>.</p>
              </div>
            </div>
            <Button asChild variant="outline" className="rounded-xl"><a href={LINK_APK}><Download /> Baixar o arquivo aprisco.apk</a></Button>
          </div>
        )}

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
          Assinado digitalmente pela igreja. As telas se atualizam sozinhas; quando sair uma versão nova do app, ele mesmo avisa.
        </p>
      </DialogContent>
    </Dialog>
  )
}
