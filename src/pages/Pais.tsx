import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Luz } from "@/components/Marca"
import { Bell, CalendarDays, HeartHandshake, QrCode, Smartphone } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp } from "@/lib/store"
import { addDias, DIAS, fmtHora, hoje, idadeTexto, MESES, parseData, primeiroNome, salaDaCrianca } from "@/lib/format"
import { ocorrenciasEntre, textoHorario } from "@/lib/agenda"
import { mola } from "@/lib/motion"
import { AvatarCrianca, CabecalhoPagina, EtiquetaSeguranca, SeloExemplo } from "@/components/comum"
import { qrFamilia } from "@/components/LeitorQR"
import { BaixarApp } from "@/components/BaixarApp"
import { ItemOcorrencia } from "@/components/janelas/Janelas"

export default function Pais() {
  const { criancas, checkins, eventos, perfil, papel, sessao, ocorrencias, salas } = useApp()
  const [qrGrande, setQrGrande] = useState(false)
  const ehResponsavel = papel === "responsavel"
  // cada pessoa da família uma vez só (a mesma mãe aparece em todos os filhos)
  const pessoas = useMemo(() => {
    const m = new Map<string, string>()
    criancas.forEach((c) => c.responsaveis.forEach((r) => r.pessoaId && m.set(r.pessoaId, r.nome)))
    return [...m].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome))
  }, [criancas])
  const [escolhaFeita, setEscolhido] = useState("")
  // as crianças chegam depois da primeira renderização: escolhe alguém quando a lista aparecer
  const escolhido = pessoas.some((x) => x.id === escolhaFeita) ? escolhaFeita : pessoas[0]?.id ?? ""
  // Responsável real: o banco já só devolve os filhos dele
  const pai = ehResponsavel ? perfil?.nome || "" : pessoas.find((x) => x.id === escolhido)?.nome ?? ""
  const filhos = ehResponsavel ? criancas : criancas.filter((c) => c.responsaveis.some((r) => r.pessoaId === escolhido))
  const eu = filhos.flatMap((c) => c.responsaveis).find((r) => (ehResponsavel ? r.usuarioId === sessao?.user.id : r.pessoaId === escolhido))
  const h = hoje()
  const proximos = ocorrenciasEntre(eventos, h, addDias(h, 60))
    .filter((o) => o.evento.tipo === "Kids" || o.evento.tipo === "Culto")
    .slice(0, 3)
    .map((o) => ({ ...o.evento, data: o.data, id: o.chave }))

  return (
    <div className="flex flex-col gap-6">
      {!ehResponsavel && (
        <CabecalhoPagina icone={<Smartphone />}
          selo={<SeloExemplo>Simulação do celular dos pais</SeloExemplo>}
          titulo="Área dos pais"
          descricao="É isso que o responsável vê no próprio celular."
          acoes={
            <Select value={escolhido} onValueChange={setEscolhido}>
              <SelectTrigger className="h-11 w-[220px] rounded-2xl bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>{pessoas.map((x) => <SelectItem key={x.id} value={x.id}>Ver como {x.nome}</SelectItem>)}</SelectContent>
            </Select>
          }
        />
      )}

      {/* Moldura de celular (só na simulação da equipe) */}
      <div className={ehResponsavel ? "mx-auto w-full max-w-[460px]" : "mx-auto w-full max-w-[400px] rounded-[44px] border-[10px] border-foreground/90 bg-background p-1 shadow-2xl shadow-primary/15 md:mt-2"}>
        {!ehResponsavel && <div className="mx-auto mb-1 mt-1 h-5 w-28 rounded-full bg-foreground/90" />}
        <AnimatePresence mode="wait">
          <motion.div key={pai} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className={ehResponsavel ? "flex flex-col gap-4" : "flex max-h-[720px] flex-col gap-4 overflow-y-auto rounded-[32px] p-3"}>
            <div className="relative overflow-clip rounded-3xl bg-hero p-5 text-hero-foreground">
              <Luz className="-right-20 -top-20 size-60" cor="var(--sun)" forca={45} respirar duracao={6} />
              <div className="relative flex items-start justify-between">
                <div>
                  <div className="text-sm opacity-80">Olá,</div>
                  <div className="font-display text-2xl font-extrabold">{primeiroNome(pai)} 👋</div>
                  <div className="mt-1 text-sm opacity-85">Seus filhos estão em boas mãos.</div>
                </div>
                <div className="grid size-10 place-items-center rounded-2xl bg-white/15"><Bell className="size-5" /></div>
              </div>
            </div>

            {eu?.pessoaId && (
              <motion.button
                layout
                onClick={() => setQrGrande(!qrGrande)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={mola}
                className="flex flex-col items-center gap-3 rounded-3xl border bg-card p-4 text-left shadow-sm"
              >
                <motion.div layout className="flex w-full items-center gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><QrCode className="size-5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">QR da família</div>
                    <div className="text-xs text-muted-foreground">Mostre na recepção para fazer o check-in rapidinho.</div>
                  </div>
                  <motion.div layout className="rounded-xl bg-white p-1.5 ring-1 ring-neutral-200" animate={{ opacity: qrGrande ? 0 : 1 }}>
                    <QRCodeSVG value={qrFamilia(eu.pessoaId)} size={44} level="M" />
                  </motion.div>
                </motion.div>
                <AnimatePresence>
                  {qrGrande && (
                    <motion.div initial={{ opacity: 0, scale: 0.8, height: 0 }} animate={{ opacity: 1, scale: 1, height: "auto" }} exit={{ opacity: 0, scale: 0.8, height: 0 }} className="rounded-2xl bg-white p-3">
                      <QRCodeSVG value={qrFamilia(eu.pessoaId)} size={220} level="M" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            )}

            {ehResponsavel && <BaixarApp />}

            {filhos.length === 0 && (
              <div className="flex flex-col items-center gap-2 rounded-3xl border bg-card p-6 text-center">
                <HeartHandshake className="size-8 text-primary" />
                <div className="font-semibold">Nenhuma criança vinculada ainda</div>
                <p className="text-sm text-muted-foreground">Peça à equipe do ministério infantil para colocar o seu WhatsApp na ficha do seu filho. Depois disso ele aparece aqui.</p>
              </div>
            )}
            {filhos.map((c, i) => {
              const k = checkins.find((x) => x.criancaId === c.id && !x.saida)
              return (
                <motion.div key={c.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...mola, delay: 0.1 + i * 0.08 }} className="flex flex-col gap-3 rounded-3xl border bg-card p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <AvatarCrianca crianca={c} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{primeiroNome(c.nome)}</div>
                      <div className="text-xs text-muted-foreground">{idadeTexto(c.nascimento)} · {salaDaCrianca(c, salas)?.nome ?? "sala a definir"}</div>
                    </div>
                    {k ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
                        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" /><span className="relative size-2 rounded-full bg-success" /></span>
                        Na sala
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">Em casa</span>
                    )}
                  </div>
                  {k ? (
                    <>
                      <EtiquetaSeguranca checkin={k} crianca={c} />
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {primeiroNome(c.nome)} entrou às {fmtHora(k.entrada)}. Na saída, mostre este QR ou diga o código <b className="font-mono text-foreground">{k.codigo}</b> para a equipe.
                      </p>
                    </>
                  ) : (
                    <p className="flex items-center gap-2 rounded-2xl bg-muted/60 p-3 text-xs text-muted-foreground"><HeartHandshake className="size-4 shrink-0" />Quando fizerem o check-in, o código de retirada aparece aqui.</p>
                  )}
                  {(() => {
                    const recados = ocorrencias.filter((o) => o.criancaId === c.id).slice(0, 3)
                    if (!recados.length) return null
                    return (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recados da equipe</div>
                        <ul className="flex flex-col gap-2">{recados.map((o) => <ItemOcorrencia key={o.id} o={o} />)}</ul>
                      </div>
                    )
                  })()}
                </motion.div>
              )
            })}

            {proximos.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...mola, delay: 0.3 }} className="rounded-3xl border bg-card p-4">
                <div className="mb-2 flex items-center gap-2 font-semibold"><CalendarDays className="size-4 text-primary" /> Próximos na igreja</div>
                {proximos.map((e) => {
                  const d = parseData(e.data)
                  return (
                    <div key={e.id} className="flex items-center gap-3 border-t py-2.5 first:border-t-0">
                      <div className="w-11 shrink-0 rounded-xl bg-warm py-1 text-center">
                        <div className="font-display font-extrabold leading-none tabular">{d.getDate()}</div>
                        <div className="text-[10px] font-semibold uppercase text-muted-foreground">{MESES[d.getMonth()]}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{e.titulo}</div>
                        <div className="text-xs text-muted-foreground">{DIAS[d.getDay()]} · {textoHorario(e)}</div>
                      </div>
                    </div>
                  )
                })}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
