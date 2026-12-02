import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Baby, CloudUpload, LogOut, QrCode, ScanLine, ShieldCheck, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useApp, useJanelas, useSalasAtivas } from "@/lib/store"
import { faixaTexto, fmtHora, primeiroNome } from "@/lib/format"
import { mola } from "@/lib/motion"
import { useLeve } from "@/lib/desempenho"
import { cn } from "@/lib/utils"
import { AlertaAlergia, AvatarCrianca, CabecalhoPagina, Cascata, ItemCascata, NumeroAnimado, Vazio } from "@/components/comum"
import { PainelCelebracoes } from "@/components/Celebracoes"

export default function Checkin() {
  const { criancas, checkins } = useApp()
  const { abrirCheckin, abrirSaida, abrirFicha } = useJanelas()
  const salas = useSalasAtivas()
  const leve = useLeve()
  const [sala, setSala] = useState<string>("Todas")
  const nomeSala = salas.find((x) => x.id === sala)?.nome

  // Só mostra check-ins cuja criança já foi carregada (os dados chegam em paralelo)
  const ids = new Set(criancas.map((c) => c.id))
  const comCrianca = checkins.filter((k) => ids.has(k.criancaId))
  const ativos = comCrianca.filter((k) => !k.saida).sort((a, b) => b.entrada.localeCompare(a.entrada))
  const visiveis = sala === "Todas" ? ativos : ativos.filter((k) => k.salaId === sala)
  const saidas = comCrianca.filter((k) => k.saida).sort((a, b) => b.saida!.localeCompare(a.saida!)).slice(0, 6)
  const crianca = (id: string) => criancas.find((c) => c.id === id)!

  // lista longa ou celular simples: sem reorganização animada (pesa muito)
  const animarLista = !leve && visiveis.length <= 40
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={<QrCode />}
        titulo="Check-in e saída"
        descricao={<>Agora · <b className="text-foreground"><NumeroAnimado valor={ativos.length} /></b> nas salas</>}
        acoes={
          <>
            <Button variant="outline" onClick={() => abrirSaida(true)} className="h-11 rounded-2xl px-5"><LogOut /> Saída com código</Button>
            <Button onClick={() => abrirCheckin(true)} className="h-11 rounded-2xl px-5 shadow-md shadow-primary/25"><QrCode /> Check-in</Button>
          </>
        }
      />

      <PainelCelebracoes />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {salas.map((s) => {
          const n = ativos.filter((k) => k.salaId === s.id).length
          const ativo = sala === s.id
          const lotacao = s.capacidade ? Math.min(1, n / s.capacidade) : 0
          return (
            <motion.button key={s.id} whileTap={{ scale: 0.97 }} onClick={() => setSala(ativo ? "Todas" : s.id)} className={cn("relative overflow-clip rounded-3xl border p-4 text-left transition-colors", ativo ? "border-primary text-primary-foreground" : "bg-card hover:border-primary/40")}>
              {ativo && <motion.span layoutId="sala-ativa" transition={mola} className="absolute inset-0 bg-primary" />}
              <div className="relative">
                <div className="flex items-center gap-1.5 text-sm font-semibold"><span className="size-2.5 shrink-0 rounded-full ring-2 ring-white/40" style={{ background: s.cor }} /><span className="truncate">{s.nome}</span></div>
                <div className={cn("text-xs", ativo ? "opacity-80" : "text-muted-foreground")}>{faixaTexto(s)}</div>
                <div className="mt-3 flex items-baseline gap-1 font-display text-3xl font-extrabold">
                  <NumeroAnimado valor={n} />
                  {s.capacidade && <span className={cn("text-sm font-semibold", ativo ? "opacity-80" : "text-muted-foreground")}>/ {s.capacidade}</span>}
                </div>
                {s.capacidade && (
                  <div className={cn("mt-2 h-1.5 overflow-hidden rounded-full", ativo ? "bg-white/25" : "bg-muted")}>
                    <motion.div className={cn("h-full rounded-full", lotacao >= 1 ? "bg-destructive" : lotacao >= 0.8 ? "bg-warning" : ativo ? "bg-white" : "bg-success")} initial={{ width: 0 }} animate={{ width: `${lotacao * 100}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                )}
              </div>
            </motion.button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-3xl border bg-card p-3 shadow-sm md:p-4">
          <div className="flex items-center justify-between px-2 pb-2 pt-1">
            <h2 className="text-lg font-bold">{sala === "Todas" ? "Todas as salas" : nomeSala}</h2>
            {sala !== "Todas" && <Button size="sm" variant="ghost" className="rounded-xl" onClick={() => setSala("Todas")}>Ver todas</Button>}
          </div>
          <motion.ul layout={animarLista} className="flex flex-col">
            <AnimatePresence initial={true} mode="popLayout">
              {visiveis.map((k, i) => {
                const c = crianca(k.criancaId)
                return (
                  <motion.li
                    layout={animarLista}
                    key={k.id}
                    initial={animarLista ? { opacity: 0, x: -14 } : false}
                    animate={{ opacity: 1, x: 0, transition: { ...mola, delay: Math.min(i * 0.04, 0.3) } }}
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.22 } }}
                    className="flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-muted/60"
                  >
                    <button onClick={() => abrirFicha(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <AvatarCrianca crianca={c} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{c.nome}</div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                          <span>{k.sala} · {fmtHora(k.entrada)}</span>
                          <span className="rounded-md bg-muted px-1.5 font-mono text-xs font-semibold tracking-wider">{k.codigo}</span>
                          {k.pendente && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sun/15 px-1.5 text-xs font-semibold text-sun-foreground dark:text-sun" title="Feito sem internet: vai sozinho quando a internet voltar">
                              <CloudUpload className="size-3" /> a enviar
                            </span>
                          )}
                          <AlertaAlergia crianca={c} compacto />
                        </div>
                      </div>
                    </button>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={() => abrirSaida(true, k.id)}>Saída</Button>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </motion.ul>
          {visiveis.length === 0 && (
            <Vazio icone={<Baby className="size-6" />} titulo="Sala vazia" texto="Quando as famílias chegarem, toque em Check-in." acao={<Button className="rounded-xl" onClick={() => abrirCheckin(true)}><QrCode /> Fazer check-in</Button>} />
          )}
        </section>

        <Cascata className="flex flex-col gap-6">
          <ItemCascata className="rounded-3xl border bg-warm p-5">
            <h2 className="mb-4 text-lg font-bold">Como funciona a segurança</h2>
            <ol className="flex flex-col gap-4">
              {[
                { i: <QrCode />, t: "Na chegada", d: "Faça o check-in. A sala é escolhida pela idade e um código de 4 letras é criado." },
                { i: <Smartphone />, t: "Etiqueta e celular", d: "A criança recebe a etiqueta. O responsável vê o mesmo código e o QR no celular." },
                { i: <ScanLine />, t: "Na saída", d: "A criança só é entregue a quem mostrar o código certo." },
              ].map((p, n) => (
                <motion.li key={n} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + n * 0.1 }} className="flex gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-card text-primary shadow-sm [&_svg]:size-5">{p.i}</div>
                  <div><div className="font-semibold">{p.t}</div><p className="text-sm text-muted-foreground">{p.d}</p></div>
                </motion.li>
              ))}
            </ol>
          </ItemCascata>

          <ItemCascata className="rounded-3xl border bg-card p-5 shadow-sm">
            <h2 className="mb-2 text-lg font-bold">Últimas saídas</h2>
            <ul className="flex flex-col">
              <AnimatePresence initial={false}>
                {saidas.map((k) => {
                  const c = crianca(k.criancaId)
                  return (
                    <motion.li layout key={k.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex items-center gap-3 border-t py-2.5 first:border-t-0">
                      <AvatarCrianca crianca={c} className="size-9 rounded-xl text-xs" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{primeiroNome(c.nome)}</div>
                        <div className="truncate text-xs text-muted-foreground">às {fmtHora(k.saida!)} com {k.retiradoPor}</div>
                      </div>
                      <ShieldCheck className="size-4 text-success" />
                    </motion.li>
                  )
                })}
              </AnimatePresence>
              {saidas.length === 0 && <li className="py-3 text-sm text-muted-foreground">Nenhuma criança saiu ainda.</li>}
            </ul>
          </ItemCascata>
        </Cascata>
      </div>
    </div>
  )
}
