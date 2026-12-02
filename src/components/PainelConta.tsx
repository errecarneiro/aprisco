import { useState, useSyncExternalStore, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "motion/react"
import { ArrowLeftRight, Building2, Camera, Check, ChevronRight, CodeXml, KeyRound, LogOut, Mail, MessageCircle, Monitor, Moon, PencilLine, Settings, Sun, X, type LucideIcon } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useApp, useIgrejaAtual } from "@/lib/store"
import { useTema, type Tema } from "@/lib/tema"
import { ROTULO_PAPEL } from "@/lib/types"
import { iniciais } from "@/lib/format"
import { contatoDe, ehContaWhatsapp } from "@/lib/contato"
import { cascata, mola, sobe } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { Luz } from "@/components/Marca"
import { JanelaMeuPerfil } from "@/components/MeuPerfil"
import { BaixarApp } from "@/components/BaixarApp"

const telaCelular = window.matchMedia("(max-width: 767px)")
function useCelular() {
  return useSyncExternalStore(
    (f) => {
      telaCelular.addEventListener("change", f)
      return () => telaCelular.removeEventListener("change", f)
    },
    () => telaCelular.matches,
  )
}

/** Foto da pessoa (ou as iniciais, enquanto não tem foto) */
export function AvatarUsuario({ className }: { className?: string }) {
  const { perfil, sessao, fotos } = useApp()
  const nome = perfil?.nome || contatoDe(sessao?.user.email)
  const url = perfil?.foto ? fotos[perfil.foto] : undefined
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden bg-marca-quente font-display font-bold text-white", className)}>
      {iniciais(nome)}
      {url && <img src={url} alt="" className="absolute inset-0 size-full object-cover" />}
    </span>
  )
}

/** Botão que abre "Minha conta": só a foto no celular; foto, nome e cargo na barra lateral */
export function BotaoConta({ completo }: { completo?: boolean }) {
  const { perfil, sessao, papel } = useApp()
  const [aberto, setAberto] = useState(false)
  const nome = perfil?.nome || contatoDe(sessao?.user.email)
  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        transition={mola}
        onClick={() => setAberto(true)}
        aria-label="Minha conta"
        className={cn("flex items-center gap-3 rounded-2xl text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", completo && "w-full p-2 hover:bg-muted/70")}
      >
        <AvatarUsuario className="size-10 rounded-xl text-sm shadow-md shadow-sun/30" />
        {completo && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{nome}</span>
              <span className="block text-xs text-muted-foreground">{papel && ROTULO_PAPEL[papel]}</span>
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </>
        )}
      </motion.button>
      <PainelConta aberto={aberto} setAberto={setAberto} />
    </>
  )
}

const TEMAS: { id: Tema; rotulo: string; icone: LucideIcon }[] = [
  { id: "claro", rotulo: "Claro", icone: Sun },
  { id: "escuro", rotulo: "Escuro", icone: Moon },
  { id: "automatico", rotulo: "Do celular", icone: Monitor },
]

/** Miniatura da tela em cada tema */
function Miniatura({ tema }: { tema: Tema }) {
  const claro = (
    <div className="flex size-full flex-col gap-1 bg-[#fbf9f4] p-1.5">
      <div className="h-2 w-3/5 rounded-full bg-[#3b3f9c]" />
      <div className="flex-1 rounded-md bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08)]" />
      <div className="h-1.5 w-2/5 rounded-full bg-[#f3b440]" />
    </div>
  )
  const escuro = (
    <div className="flex size-full flex-col gap-1 bg-[#15162b] p-1.5">
      <div className="h-2 w-3/5 rounded-full bg-[#a9a6f5]" />
      <div className="flex-1 rounded-md bg-[#22243f]" />
      <div className="h-1.5 w-2/5 rounded-full bg-[#f3b440]" />
    </div>
  )
  if (tema === "claro") return claro
  if (tema === "escuro") return escuro
  return (
    <div className="relative size-full">
      {claro}
      <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">{escuro}</div>
    </div>
  )
}

function Secao({ titulo, icone, children, className }: { titulo: string; icone?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <motion.section variants={sobe} className={cn("flex flex-col gap-2", className)}>
      <h3 className="flex items-center gap-1.5 px-1 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{icone}{titulo}</h3>
      {children}
    </motion.section>
  )
}

function Linha({ icone: Icone, rotulo, descricao, onClick }: { icone: LucideIcon; rotulo: string; descricao?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-muted/60 active:bg-muted">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary [&_svg]:size-[18px]"><Icone /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{rotulo}</span>
        {descricao && <span className="block truncate text-xs text-muted-foreground">{descricao}</span>}
      </span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </button>
  )
}

/**
 * "Minha conta": tudo que é da pessoa num lugar só, sem repetir o que já está no menu.
 * No celular sobe de baixo; no computador abre de lado.
 */
export function PainelConta({ aberto, setAberto }: { aberto: boolean; setAberto: (v: boolean) => void }) {
  const celular = useCelular()
  const { perfil, sessao, sair, papel, igrejas, escolherIgreja } = useApp()
  const igreja = useIgrejaAtual()
  const { tema, definir } = useTema()
  const irPara = useNavigate()
  const [editar, setEditar] = useState(false)
  const [saindo, setSaindo] = useState(false)

  const email = sessao?.user.email
  const pelaWhatsapp = ehContaWhatsapp(email)
  const nome = perfil?.nome || contatoDe(email)
  const dev = !!perfil?.desenvolvedor
  const admin = papel === "admin" || papel === "desenvolvedor"
  const podeTrocar = igrejas.length > 1 || dev
  const ir = (para: string) => {
    setAberto(false)
    irPara(para)
  }

  return (
    <>
      <Sheet open={aberto} onOpenChange={(v) => { setAberto(v); if (!v) setSaindo(false) }}>
        <SheetContent
          side={celular ? "bottom" : "right"}
          showCloseButton={false}
          className={cn("gap-0 overflow-y-auto overscroll-contain border-0 p-0", celular ? "max-h-[92dvh] rounded-t-[28px]" : "w-full sm:max-w-[400px]")}
        >
          <SheetTitle className="sr-only">Minha conta</SheetTitle>
          <SheetDescription className="sr-only">Seus dados, foto, igreja e aparência do app.</SheetDescription>
          {celular && <div aria-hidden className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-muted-foreground/25" />}

          <motion.div variants={cascata} initial="oculto" animate="visivel" className="flex flex-col gap-5 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-4">
            {/* Cartão da pessoa */}
            <motion.div variants={sobe} className="relative overflow-hidden rounded-3xl bg-marca p-5 text-white shadow-lg shadow-primary/25">
              <div aria-hidden className="pontilhado absolute inset-0 opacity-40" />
              <Luz className="-right-24 -top-24 size-64" cor="var(--sun)" forca={45} respirar duracao={7} />
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25">
                <X className="size-4" />
              </button>
              <div className="relative flex items-center gap-4">
                <motion.button type="button" whileTap={{ scale: 0.95 }} transition={mola} onClick={() => setEditar(true)} aria-label="Trocar foto" className="relative shrink-0">
                  <AvatarUsuario className="size-20 rounded-[26px] text-2xl ring-4 ring-white/25" />
                  <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-white text-primary shadow-md ring-2 ring-[var(--marca-2)]">
                    <Camera className="size-4" />
                  </span>
                </motion.button>
                <div className="min-w-0 flex-1 pr-8">
                  <div className="truncate font-display text-xl font-extrabold leading-tight">{nome}</div>
                  <div className="mt-1 flex items-center gap-1.5 truncate text-sm text-white/80">
                    {pelaWhatsapp ? <MessageCircle className="size-3.5 shrink-0" /> : <Mail className="size-3.5 shrink-0" />}
                    <span className="truncate">{contatoDe(email)}</span>
                  </div>
                  {papel && <span className="mt-2 inline-block rounded-full bg-white/18 px-2.5 py-0.5 text-xs font-semibold ring-1 ring-white/25">{ROTULO_PAPEL[papel]}</span>}
                </div>
              </div>
              <button type="button" onClick={() => setEditar(true)} className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white/15 py-2.5 text-sm font-semibold ring-1 ring-white/20 transition-colors hover:bg-white/22">
                <PencilLine className="size-4" /> Editar meus dados e foto
              </button>
            </motion.div>

            {/* Igreja */}
            {igreja && (
              <Secao titulo="Igreja">
                <div className="flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-sm">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sun/25 text-sun-foreground dark:text-sun"><Building2 className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{igreja.nome}</div>
                    <div className="truncate text-xs text-muted-foreground">{[igreja.cidade, papel && ROTULO_PAPEL[papel]].filter(Boolean).join(" · ")}</div>
                  </div>
                  {podeTrocar && (
                    <button type="button" onClick={() => { setAberto(false); void escolherIgreja(null) }} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-muted px-3 py-2 text-xs font-semibold transition-colors hover:bg-muted/70">
                      <ArrowLeftRight className="size-3.5" /> Trocar
                    </button>
                  )}
                </div>
              </Secao>
            )}

            {/* Gestão: no computador já está na barra lateral, então só aparece no celular */}
            {celular && admin && (
              <Secao titulo="Gestão">
                <div className="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm">
                  <Linha icone={KeyRound} rotulo="Acessos" descricao="Quem entra e o que cada um pode fazer" onClick={() => ir("/acessos")} />
                  <Linha icone={Settings} rotulo="Configurações" descricao="Salas, locais, tipos de evento e mais" onClick={() => ir("/configuracoes")} />
                </div>
              </Secao>
            )}
            {celular && dev && (
              <Secao titulo="Desenvolvedor" icone={<CodeXml className="size-3.5 text-amber-600 dark:text-amber-300" />}>
                <div className="divide-y overflow-hidden rounded-2xl border border-dashed border-amber-400/60 bg-card shadow-sm">
                  <Linha icone={Building2} rotulo="Igrejas" descricao="Todas as igrejas do Aprisco" onClick={() => ir("/igrejas")} />
                </div>
              </Secao>
            )}

            {/* Aparência */}
            <Secao titulo="Aparência">
              <div className="grid grid-cols-3 gap-2">
                {TEMAS.map(({ id, rotulo, icone: Icone }) => {
                  const ativo = tema === id
                  return (
                    <motion.button
                      key={id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={mola}
                      onClick={() => definir(id)}
                      aria-pressed={ativo}
                      className={cn("relative flex flex-col gap-2 rounded-2xl border bg-card p-2 text-left shadow-sm transition-colors", ativo ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/40")}
                    >
                      <div className="h-16 overflow-hidden rounded-xl border"><Miniatura tema={id} /></div>
                      <span className="flex items-center gap-1 px-0.5 text-xs font-semibold"><Icone className="size-3.5" /> {rotulo}</span>
                      {ativo && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={mola} className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                          <Check className="size-3" strokeWidth={3} />
                        </motion.span>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            </Secao>

            {celular && <motion.div variants={sobe}><BaixarApp /></motion.div>}

            {/* Sair (pede confirmação para não sair sem querer) */}
            <motion.div variants={sobe}>
              {saindo ? (
                <div className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-2 pl-4">
                  <span className="flex-1 text-sm font-medium">Sair da sua conta?</span>
                  <button type="button" onClick={() => setSaindo(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted">Não</button>
                  <button type="button" onClick={() => { setAberto(false); void sair() }} className="rounded-xl bg-destructive px-4 py-2 text-sm font-semibold text-white">Sair</button>
                </div>
              ) : (
                <button type="button" onClick={() => setSaindo(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl border bg-card py-3 text-sm font-semibold text-destructive shadow-sm transition-colors hover:bg-destructive/5">
                  <LogOut className="size-4" /> Sair da conta
                </button>
              )}
            </motion.div>
          </motion.div>
        </SheetContent>
      </Sheet>
      <JanelaMeuPerfil aberta={editar} setAberta={setEditar} />
    </>
  )
}
