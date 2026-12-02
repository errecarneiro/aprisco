import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, Check, Download, FolderDown, Globe, ShieldCheck, Smartphone, ToggleRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FundoVivo, LogoMarca } from "@/components/Marca"
import { CompartilharApp, QRDoApp } from "@/components/QRApp"
import { buscarUltimoLancamento, LINK_APK, megabytes, type Lancamento } from "@/lib/versaoApp"
import { cascata, mola, sobe } from "@/lib/motion"

type Aparelho = "android" | "ios" | "computador"

function detectar(): Aparelho {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return "android"
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios"
  return "computador"
}

/** Navegador de dentro do Instagram/Facebook costuma bloquear downloads */
const navegadorDeApp = () => /FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent)

/** Baixa o arquivo sem sair da página (o servidor manda como download) */
function iniciarDownload() {
  const a = Object.assign(document.createElement("a"), { href: LINK_APK, download: "aprisco.apk", rel: "noopener" })
  document.body.appendChild(a)
  a.click()
  a.remove()
}

const ESPERA = 1800

/**
 * aprisco.../baixar: o que vai no QR e no link compartilhado no grupo.
 * No Android já começa a baixar aqui mesmo (sem passar pelo GitHub) e ensina a instalar.
 */
export default function Baixar() {
  const [aparelho] = useState(detectar)
  const [lancamento, setLancamento] = useState<Lancamento | null | undefined>(undefined)
  const [fase, setFase] = useState<"preparando" | "baixando">("preparando")

  useEffect(() => {
    document.title = "Baixar o app Aprisco"
    void buscarUltimoLancamento().then(setLancamento)
  }, [])

  // Android: conta um instante (para a pessoa ver o que está acontecendo) e já baixa
  useEffect(() => {
    if (aparelho !== "android" || navegadorDeApp()) return
    const t = window.setTimeout(() => {
      iniciarDownload()
      setFase("baixando")
    }, ESPERA)
    return () => clearTimeout(t)
  }, [aparelho])

  const info = lancamento ? `Versão ${lancamento.versao} · ${megabytes(lancamento.tamanho)} MB` : "Para Android · assinado pela igreja"

  return (
    <div className="relative grid min-h-dvh place-items-center px-4 py-10">
      <FundoVivo intenso />
      <motion.main variants={cascata} initial="oculto" animate="visivel" className="flex w-full max-w-md flex-col items-center gap-6">
        <motion.div variants={sobe} className="flex flex-col items-center gap-3 text-center">
          <div className="relative">
            <span aria-hidden className="anel-pulso absolute inset-0 rounded-[28px] bg-primary/25" />
            <LogoMarca className="size-20 rounded-[28px]" animar={false} />
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">App Aprisco</h1>
          <p className="text-balance text-muted-foreground">Crianças, check-in e agenda da igreja na palma da mão.</p>
        </motion.div>

        {aparelho === "android" && (
          <motion.section variants={sobe} className="w-full rounded-3xl border bg-card p-5 shadow-lg">
            {navegadorDeApp() ? (
              <div className="flex flex-col gap-3 text-sm">
                <div className="flex items-center gap-2 font-display text-lg font-bold"><Globe className="size-5 text-primary" /> Abra no Chrome</div>
                <p className="text-muted-foreground">Este navegador não deixa baixar apps. Toque nos <b>três pontinhos</b> lá em cima e escolha <b>Abrir no Chrome</b> (ou no navegador).</p>
                <Button size="lg" className="h-12 rounded-2xl" onClick={iniciarDownload}><Download /> Tentar baixar mesmo assim</Button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <div className="relative grid size-14 shrink-0 place-items-center">
                    <AnimatePresence mode="wait" initial={false}>
                      {fase === "preparando" ? (
                        <motion.svg key="contando" viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" exit={{ opacity: 0, scale: 0.8 }}>
                          <circle cx="28" cy="28" r="24" fill="none" strokeWidth="4" className="stroke-muted" />
                          <motion.circle cx="28" cy="28" r="24" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-primary" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: ESPERA / 1000, ease: "linear" }} />
                        </motion.svg>
                      ) : (
                        <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={mola} className="absolute inset-0 grid place-items-center rounded-full bg-success text-white shadow-md shadow-success/30">
                          <Check className="size-7" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {fase === "preparando" && <Download className="size-5 text-primary" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold">{fase === "preparando" ? "Seu download vai começar…" : "Download iniciado!"}</div>
                    <div className="text-sm text-muted-foreground">{info}</div>
                  </div>
                </div>

                <ol className="mt-5 flex flex-col gap-3">
                  <Passo n={1} icone={FolderDown}>Quando terminar, toque no arquivo <b>aprisco.apk</b> (aparece na notificação ou em <b>Downloads</b>).</Passo>
                  <Passo n={2} icone={ToggleRight}>Se o celular pedir, toque em <b>Configurações</b> e ligue <b>Permitir desta fonte</b>.</Passo>
                  <Passo n={3} icone={Smartphone}>Volte e toque em <b>Instalar</b>. Pronto: o Aprisco fica na tela do celular.</Passo>
                </ol>

                <Button size="lg" variant={fase === "baixando" ? "outline" : "default"} className="mt-5 h-12 w-full rounded-2xl text-base" onClick={() => { iniciarDownload(); setFase("baixando") }}>
                  <Download /> {fase === "baixando" ? "Não começou? Baixar de novo" : "Baixar agora"}
                </Button>
              </>
            )}
          </motion.section>
        )}

        {aparelho === "ios" && (
          <motion.section variants={sobe} className="w-full rounded-3xl border bg-card p-5 text-center shadow-lg">
            <div className="font-display text-lg font-bold">No iPhone, é pelo navegador</div>
            <p className="mt-1 text-sm text-muted-foreground">O app é para Android. No iPhone, o Aprisco funciona igualzinho pelo Safari: é só entrar.</p>
            <Button asChild size="lg" className="mt-4 h-12 w-full rounded-2xl text-base"><a href="/">Abrir o Aprisco <ArrowRight /></a></Button>
          </motion.section>
        )}

        {aparelho === "computador" && (
          <motion.section variants={sobe} className="flex w-full flex-col items-center gap-4 rounded-3xl border bg-card p-6 text-center shadow-lg">
            <QRDoApp tamanho={200} />
            <div>
              <div className="font-display text-lg font-bold">Aponte a câmera do Android</div>
              <p className="text-sm text-muted-foreground">O download começa sozinho no celular. {info}.</p>
            </div>
            <Button asChild variant="outline" className="w-full rounded-xl"><a href={LINK_APK} download="aprisco.apk"><Download /> Baixar o arquivo aprisco.apk</a></Button>
          </motion.section>
        )}

        <motion.div variants={sobe} className="w-full">
          <div className="mb-2 text-center text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Mande para outras famílias</div>
          <CompartilharApp />
        </motion.div>

        <motion.p variants={sobe} className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
          App oficial, assinado digitalmente pela igreja. Ele mesmo avisa quando sair uma versão nova.
        </motion.p>
        <motion.a variants={sobe} href="/" className="text-sm font-semibold text-primary hover:underline">Já tenho o app · Entrar no Aprisco</motion.a>
      </motion.main>
    </div>
  )
}

function Passo({ n, icone: Icone, children }: { n: number; icone: typeof Download; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-sm">
      <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icone className="size-[18px]" />
        <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-sun text-[10px] font-bold text-sun-foreground">{n}</span>
      </span>
      <span className="pt-1.5">{children}</span>
    </li>
  )
}
