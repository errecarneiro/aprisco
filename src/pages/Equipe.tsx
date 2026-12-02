import { motion } from "motion/react"
import { ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApp } from "@/lib/store"
import { mensagemErro } from "@/lib/supabase"
import { iniciais } from "@/lib/format"
import { mola } from "@/lib/motion"
import type { Papel } from "@/lib/types"
import { CabecalhoPagina } from "@/components/comum"

const PAPEIS: Record<Papel, { rotulo: string; descricao: string }> = {
  admin: { rotulo: "Administração", descricao: "Tudo, inclusive financeiro e equipe" },
  equipe: { rotulo: "Equipe", descricao: "Crianças, check-in, saída e agenda" },
  responsavel: { rotulo: "Responsável", descricao: "Vê só os próprios filhos" },
}

export default function Equipe() {
  const { perfis, perfil, mudarPapel } = useApp()

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Equipe e acessos" descricao="Quem cria conta entra como responsável. Promova aqui quem faz parte da equipe." />
      <div className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(PAPEIS) as Papel[]).map((p) => (
          <div key={p} className="rounded-3xl border bg-card p-4">
            <div className="font-semibold">{PAPEIS[p].rotulo}</div>
            <div className="text-sm text-muted-foreground">{PAPEIS[p].descricao}</div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular">{perfis.filter((x) => x.papel === p).length}</div>
          </div>
        ))}
      </div>
      <section className="rounded-3xl border bg-card p-3 shadow-sm md:p-4">
        <ul className="flex flex-col">
          {perfis.map((p, i) => (
            <motion.li key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...mola, delay: Math.min(i * 0.04, 0.3) }} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-3 hover:bg-muted/50">
              <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 font-display text-sm font-bold text-primary">{iniciais(p.nome || p.email || "?")}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.nome || "Sem nome"} {p.id === perfil?.id && <span className="text-xs font-normal text-muted-foreground">(você)</span>}</div>
                <div className="truncate text-sm text-muted-foreground">{p.email}</div>
              </div>
              {p.id === perfil?.id ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><ShieldCheck className="size-3.5" />{PAPEIS[p.papel].rotulo}</span>
              ) : (
                <Select
                  value={p.papel}
                  onValueChange={async (v) => {
                    try {
                      await mudarPapel(p.id, v as Papel)
                      toast.success(`${p.nome || p.email} agora é ${PAPEIS[v as Papel].rotulo}`)
                    } catch (e) {
                      toast.error(mensagemErro(e))
                    }
                  }}
                >
                  <SelectTrigger className="h-10 w-[170px] rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{(Object.keys(PAPEIS) as Papel[]).map((x) => <SelectItem key={x} value={x}>{PAPEIS[x].rotulo}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </motion.li>
          ))}
        </ul>
      </section>
    </div>
  )
}
