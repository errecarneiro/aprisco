import { create } from "zustand"
import type { RealtimeChannel, Session } from "@supabase/supabase-js"
import { supabase } from "./supabase"
import { addDias, hoje, isoData, type Sala } from "./format"
import { CORES } from "./seed"
import type { Checkin, Crianca, Evento, Lancamento, Papel, Perfil, Responsavel } from "./types"

type LinhaCrianca = {
  id: string; nome: string; nascimento: string; alergias: string; observacoes: string; cor: string
  responsaveis: { nome: string; parentesco: string; telefone: string; email: string | null }[]
}
type LinhaCheckin = { id: string; crianca_id: string; codigo: string; sala: string; entrada: string; saida: string | null; retirado_por: string | null }
type LinhaEvento = { id: string; titulo: string; data: string; hora: string; local: string; tipo: Evento["tipo"]; vagas: number; inscritos: number }
type LinhaLancamento = { id: string; data: string; descricao: string; categoria: string; tipo: Lancamento["tipo"]; valor: number | string }

const paraCrianca = (r: LinhaCrianca): Crianca => ({
  id: r.id, nome: r.nome, nascimento: r.nascimento, alergias: r.alergias, observacoes: r.observacoes, cor: r.cor,
  responsaveis: r.responsaveis ?? [],
})
const paraCheckin = (r: LinhaCheckin): Checkin => ({
  id: r.id, criancaId: r.crianca_id, codigo: r.codigo, sala: r.sala as Sala, entrada: r.entrada,
  saida: r.saida ?? undefined, retiradoPor: r.retirado_por ?? undefined,
})
const paraEvento = (r: LinhaEvento): Evento => ({ ...r, hora: r.hora.slice(0, 5) })
const paraLancamento = (r: LinhaLancamento): Lancamento => ({ ...r, valor: Number(r.valor) })

function falhou(error: unknown): never {
  throw error
}

type Estado = {
  sessao: Session | null
  perfil: Perfil | null
  pronto: boolean
  carregando: boolean
  criancas: Crianca[]
  checkins: Checkin[]
  eventos: Evento[]
  lancamentos: Lancamento[]
  perfis: Perfil[]

  iniciar: () => () => void
  carregar: () => Promise<void>
  sair: () => Promise<void>
  addCrianca: (c: Omit<Crianca, "id" | "cor">) => Promise<Crianca>
  fazerCheckin: (criancaId: string) => Promise<Checkin>
  fazerSaida: (checkinId: string, codigo: string, retiradoPor: string) => Promise<void>
  addEvento: (e: Omit<Evento, "id" | "inscritos">) => Promise<void>
  inscrever: (eventoId: string) => Promise<void>
  addLancamento: (l: Omit<Lancamento, "id">) => Promise<void>
  mudarPapel: (perfilId: string, papel: Papel) => Promise<void>
}

let canal: RealtimeChannel | null = null

export const useApp = create<Estado>()((set, get) => {
  async function carregarCheckins() {
    // Ativos + os que saíram nas últimas 24h (para "Últimas saídas")
    const desde = new Date(Date.now() - 24 * 3600_000).toISOString()
    const { data, error } = await supabase.from("checkins").select("*").or(`saida.is.null,saida.gte.${desde}`).order("entrada")
    if (error) falhou(error)
    set({ checkins: (data as LinhaCheckin[]).map(paraCheckin) })
  }
  async function carregarEventos() {
    const { data, error } = await supabase.from("eventos").select("*").gte("data", isoData(addDias(hoje(), -1))).order("data")
    if (error) falhou(error)
    set({ eventos: (data as LinhaEvento[]).map(paraEvento) })
  }

  function assinarTempoReal() {
    canal?.unsubscribe()
    canal = supabase
      .channel("aprisco")
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, () => void carregarCheckins())
      .on("postgres_changes", { event: "*", schema: "public", table: "eventos" }, () => void carregarEventos())
      .subscribe()
  }

  async function aoMudarSessao(sessao: Session | null) {
    set({ sessao })
    if (!sessao) {
      canal?.unsubscribe()
      canal = null
      set({ perfil: null, criancas: [], checkins: [], eventos: [], lancamentos: [], perfis: [], pronto: true })
      return
    }
    // O perfil é criado por um gatilho no banco; tenta algumas vezes logo após o cadastro
    let perfil: Perfil | null = null
    for (let i = 0; i < 4 && !perfil; i++) {
      const { data } = await supabase.from("perfis").select("id, nome, email, papel").eq("id", sessao.user.id).maybeSingle()
      perfil = data as Perfil | null
      if (!perfil) await new Promise((r) => setTimeout(r, 500))
    }
    set({ perfil, pronto: true })
    await get().carregar()
    assinarTempoReal()
  }

  return {
    sessao: null,
    perfil: null,
    pronto: false,
    carregando: false,
    criancas: [],
    checkins: [],
    eventos: [],
    lancamentos: [],
    perfis: [],

    iniciar: () => {
      supabase.auth.getSession().then(({ data }) => void aoMudarSessao(data.session))
      const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
        if (evento === "INITIAL_SESSION" || evento === "TOKEN_REFRESHED") return
        // Não chamar o Supabase dentro do callback (evita travamento); adia um tique
        setTimeout(() => void aoMudarSessao(sessao), 0)
      })
      return () => data.subscription.unsubscribe()
    },

    carregar: async () => {
      const papel = get().perfil?.papel
      set({ carregando: true })
      try {
        const criancas = supabase.from("criancas").select("id, nome, nascimento, alergias, observacoes, cor, responsaveis(nome, parentesco, telefone, email)").order("nome")
        const tarefas: PromiseLike<unknown>[] = [
          criancas.then(({ data, error }) => {
            if (error) falhou(error)
            set({ criancas: (data as LinhaCrianca[]).map(paraCrianca) })
          }),
          carregarCheckins(),
          carregarEventos(),
        ]
        if (papel === "admin") {
          const desde = isoData(new Date(hoje().getFullYear(), hoje().getMonth() - 11, 1))
          tarefas.push(
            supabase.from("lancamentos").select("*").gte("data", desde).order("data", { ascending: false }).then(({ data, error }) => {
              if (error) falhou(error)
              set({ lancamentos: (data as LinhaLancamento[]).map(paraLancamento) })
            }),
            supabase.from("perfis").select("id, nome, email, papel").order("nome").then(({ data, error }) => {
              if (error) falhou(error)
              set({ perfis: data as Perfil[] })
            }),
          )
        }
        await Promise.all(tarefas)
      } finally {
        set({ carregando: false })
      }
    },

    sair: async () => {
      await supabase.auth.signOut()
    },

    addCrianca: async (c) => {
      const cor = CORES[get().criancas.length % CORES.length]
      const { data, error } = await supabase
        .from("criancas")
        .insert({ nome: c.nome, nascimento: c.nascimento, alergias: c.alergias, observacoes: c.observacoes, cor })
        .select("id")
        .single()
      if (error) falhou(error)
      const resp: (Responsavel & { crianca_id: string })[] = c.responsaveis.map((r) => ({
        crianca_id: data.id, nome: r.nome, parentesco: r.parentesco, telefone: r.telefone, email: r.email || null,
      }))
      if (resp.length) {
        const { error: e2 } = await supabase.from("responsaveis").insert(resp)
        if (e2) falhou(e2)
      }
      const nova: Crianca = { ...c, id: data.id, cor }
      set((s) => ({ criancas: [...s.criancas, nova].sort((a, b) => a.nome.localeCompare(b.nome)) }))
      return nova
    },

    fazerCheckin: async (criancaId) => {
      const { data, error } = await supabase.rpc("fazer_checkin", { p_crianca: criancaId })
      if (error) falhou(error)
      const k = paraCheckin(data as LinhaCheckin)
      set((s) => ({ checkins: [...s.checkins.filter((x) => x.id !== k.id), k] }))
      return k
    },

    fazerSaida: async (checkinId, codigo, retiradoPor) => {
      const { data, error } = await supabase.rpc("fazer_saida", { p_checkin: checkinId, p_codigo: codigo, p_retirado_por: retiradoPor })
      if (error) falhou(error)
      const k = paraCheckin(data as LinhaCheckin)
      set((s) => ({ checkins: s.checkins.map((x) => (x.id === k.id ? k : x)) }))
    },

    addEvento: async (e) => {
      const { data, error } = await supabase.from("eventos").insert(e).select("*").single()
      if (error) falhou(error)
      set((s) => ({ eventos: [...s.eventos, paraEvento(data as LinhaEvento)] }))
    },

    inscrever: async (eventoId) => {
      const { data, error } = await supabase.rpc("inscrever_evento", { p_evento: eventoId })
      if (error) falhou(error)
      const ev = paraEvento(data as LinhaEvento)
      set((s) => ({ eventos: s.eventos.map((x) => (x.id === ev.id ? ev : x)) }))
    },

    addLancamento: async (l) => {
      const { data, error } = await supabase
        .from("lancamentos")
        .insert({ ...l, criado_por: get().sessao?.user.id })
        .select("*")
        .single()
      if (error) falhou(error)
      set((s) => ({ lancamentos: [paraLancamento(data as LinhaLancamento), ...s.lancamentos] }))
    },

    mudarPapel: async (perfilId, papel) => {
      const { error } = await supabase.from("perfis").update({ papel }).eq("id", perfilId)
      if (error) falhou(error)
      set((s) => ({ perfis: s.perfis.map((p) => (p.id === perfilId ? { ...p, papel } : p)) }))
    },
  }
})

export const useEquipe = () => useApp((s) => s.perfil?.papel === "admin" || s.perfil?.papel === "equipe")
export const useAdmin = () => useApp((s) => s.perfil?.papel === "admin")

/** Estado das janelas (diálogos) abertas, para qualquer tela poder abrir check-in, saída, ficha etc. */
type Janelas = {
  checkin: boolean
  saida: { aberta: boolean; checkinId?: string }
  novaCrianca: boolean
  fichaId: string | null
  abrirCheckin: (v: boolean) => void
  abrirSaida: (aberta: boolean, checkinId?: string) => void
  abrirNovaCrianca: (v: boolean) => void
  abrirFicha: (id: string | null) => void
}

export const useJanelas = create<Janelas>()((set) => ({
  checkin: false,
  saida: { aberta: false },
  novaCrianca: false,
  fichaId: null,
  abrirCheckin: (v) => set({ checkin: v }),
  abrirSaida: (aberta, checkinId) => set({ saida: { aberta, checkinId } }),
  abrirNovaCrianca: (v) => set({ novaCrianca: v }),
  abrirFicha: (id) => set({ fichaId: id }),
}))
