import { create } from "zustand"
import type { RealtimeChannel, Session } from "@supabase/supabase-js"
import { supabase, tipoLinkInicial } from "./supabase"
import { addDias, hoje, isoData, type Sala } from "./format"
import { CORES } from "./seed"
import type { Checkin, Crianca, Evento, Igreja, Lancamento, Membro, Papel, PapelIgreja, Perfil, Responsavel, ResultadoConvite } from "./types"

type LinhaResp = { id: string; nome: string; parentesco: string; telefone: string; email: string | null; usuario_id: string | null }
type LinhaCrianca = { id: string; nome: string; nascimento: string; alergias: string; observacoes: string; cor: string; responsaveis: LinhaResp[] }
type LinhaCheckin = { id: string; crianca_id: string; codigo: string; sala: string; entrada: string; saida: string | null; retirado_por: string | null }
type LinhaEvento = { id: string; titulo: string; data: string; hora: string; local: string; tipo: Evento["tipo"]; vagas: number; inscritos: number }
type LinhaLancamento = { id: string; data: string; descricao: string; categoria: string; tipo: Lancamento["tipo"]; valor: number | string }

const paraResp = (r: LinhaResp): Responsavel => ({ id: r.id, nome: r.nome, parentesco: r.parentesco, telefone: r.telefone, email: r.email, usuarioId: r.usuario_id })
const paraCrianca = (r: LinhaCrianca): Crianca => ({
  id: r.id, nome: r.nome, nascimento: r.nascimento, alergias: r.alergias, observacoes: r.observacoes, cor: r.cor,
  responsaveis: (r.responsaveis ?? []).map(paraResp),
})
const paraCheckin = (r: LinhaCheckin): Checkin => ({
  id: r.id, criancaId: r.crianca_id, codigo: r.codigo, sala: r.sala as Sala, entrada: r.entrada,
  saida: r.saida ?? undefined, retiradoPor: r.retirado_por ?? undefined,
})
const paraEvento = ({ id, titulo, data, hora, local, tipo, vagas, inscritos }: LinhaEvento): Evento => ({ id, titulo, data, hora: hora.slice(0, 5), local, tipo, vagas, inscritos })
const paraLancamento = ({ id, data, descricao, categoria, tipo, valor }: LinhaLancamento): Lancamento => ({ id, data, descricao, categoria, tipo, valor: Number(valor) })

const SELECT_CRIANCA = "id, nome, nascimento, alergias, observacoes, cor, responsaveis(id, nome, parentesco, telefone, email, usuario_id)"
const CHAVE_IGREJA = "aprisco-igreja"

function falhou(error: unknown): never {
  throw error
}
function lerIgrejaSalva() {
  try { return localStorage.getItem(CHAVE_IGREJA) } catch { return null }
}
function salvarIgreja(id: string | null) {
  try { if (id) localStorage.setItem(CHAVE_IGREJA, id); else localStorage.removeItem(CHAVE_IGREJA) } catch { /* sem armazenamento */ }
}

type Estado = {
  sessao: Session | null
  perfil: Perfil | null
  pronto: boolean
  carregando: boolean
  /** a pessoa chegou por convite/recuperação e precisa criar a senha */
  definirSenha: boolean
  igrejas: Igreja[]
  vinculos: { igreja_id: string; papel: PapelIgreja }[]
  igrejaId: string | null
  papel: Papel | null

  criancas: Crianca[]
  checkins: Checkin[]
  eventos: Evento[]
  lancamentos: Lancamento[]
  membros: Membro[]

  iniciar: () => () => void
  escolherIgreja: (id: string | null) => Promise<void>
  carregar: () => Promise<void>
  sair: () => Promise<void>
  salvarSenha: (senha: string) => Promise<void>

  addCrianca: (c: Omit<Crianca, "id" | "cor">) => Promise<Crianca>
  addResponsavel: (criancaId: string, r: Responsavel) => Promise<void>
  fazerCheckin: (criancaId: string) => Promise<Checkin>
  fazerSaida: (checkinId: string, codigo: string, retiradoPor: string) => Promise<void>
  addEvento: (e: Omit<Evento, "id" | "inscritos">) => Promise<void>
  inscrever: (eventoId: string) => Promise<void>
  addLancamento: (l: Omit<Lancamento, "id">) => Promise<void>

  convidar: (dados: { email: string; nome: string; papel: PapelIgreja }) => Promise<ResultadoConvite>
  mudarPapel: (membroId: string, papel: PapelIgreja) => Promise<void>
  removerAcesso: (membroId: string) => Promise<void>
  criarIgreja: (nome: string, cidade: string) => Promise<Igreja>
}

let canal: RealtimeChannel | null = null

export const useApp = create<Estado>()((set, get) => {
  const igreja = () => {
    const id = get().igrejaId
    if (!id) throw new Error("Escolha uma igreja primeiro.")
    return id
  }

  async function carregarCheckins() {
    const id = get().igrejaId
    if (!id) return
    const desde = new Date(Date.now() - 24 * 3600_000).toISOString()
    const { data, error } = await supabase.from("checkins").select("*").eq("igreja_id", id).or(`saida.is.null,saida.gte.${desde}`).order("entrada")
    if (error) falhou(error)
    set({ checkins: (data as LinhaCheckin[]).map(paraCheckin) })
  }
  async function carregarEventos() {
    const id = get().igrejaId
    if (!id) return
    const { data, error } = await supabase.from("eventos").select("*").eq("igreja_id", id).gte("data", isoData(addDias(hoje(), -1))).order("data")
    if (error) falhou(error)
    set({ eventos: (data as LinhaEvento[]).map(paraEvento) })
  }
  async function carregarMembros() {
    const id = get().igrejaId
    if (!id) return
    const { data, error } = await supabase.from("membros").select("*").eq("igreja_id", id).order("nome")
    if (error) falhou(error)
    set({ membros: data as Membro[] })
  }

  function assinarTempoReal() {
    canal?.unsubscribe()
    const id = get().igrejaId
    if (!id) return
    const filtro = `igreja_id=eq.${id}`
    canal = supabase
      .channel(`aprisco-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins", filter: filtro }, () => void carregarCheckins())
      .on("postgres_changes", { event: "*", schema: "public", table: "eventos", filter: filtro }, () => void carregarEventos())
      .subscribe()
  }

  function papelNa(id: string | null): Papel | null {
    const { perfil, vinculos } = get()
    if (perfil?.desenvolvedor) return "desenvolvedor"
    return vinculos.find((v) => v.igreja_id === id)?.papel ?? null
  }

  async function aoMudarSessao(sessao: Session | null) {
    set({ sessao })
    if (!sessao) {
      canal?.unsubscribe()
      canal = null
      set({ perfil: null, igrejas: [], vinculos: [], igrejaId: null, papel: null, criancas: [], checkins: [], eventos: [], lancamentos: [], membros: [], pronto: true, definirSenha: false })
      return
    }
    // O perfil é criado por um gatilho no banco; tenta algumas vezes logo após o cadastro
    let perfil: Perfil | null = null
    for (let i = 0; i < 4 && !perfil; i++) {
      const { data } = await supabase.from("perfis").select("id, nome, email, desenvolvedor, precisa_senha").eq("id", sessao.user.id).maybeSingle()
      perfil = data as Perfil | null
      if (!perfil) await new Promise((r) => setTimeout(r, 500))
    }
    const [{ data: vinculos }, { data: igrejas }] = await Promise.all([
      supabase.from("membros").select("igreja_id, papel").eq("usuario_id", sessao.user.id),
      supabase.from("igrejas").select("id, nome, cidade").order("nome"),
    ])
    const lista = (igrejas ?? []) as Igreja[]
    const salva = lerIgrejaSalva()
    const igrejaId = lista.find((i) => i.id === salva)?.id ?? (lista.length === 1 ? lista[0].id : null)
    set({
      perfil,
      vinculos: (vinculos ?? []) as Estado["vinculos"],
      igrejas: lista,
      definirSenha: get().definirSenha || !!perfil?.precisa_senha || tipoLinkInicial === "recovery",
    })
    set({ igrejaId, papel: papelNa(igrejaId), pronto: true })
    if (igrejaId) {
      await get().carregar()
      assinarTempoReal()
    }
  }

  return {
    sessao: null,
    perfil: null,
    pronto: false,
    carregando: false,
    definirSenha: false,
    igrejas: [],
    vinculos: [],
    igrejaId: null,
    papel: null,
    criancas: [],
    checkins: [],
    eventos: [],
    lancamentos: [],
    membros: [],

    iniciar: () => {
      supabase.auth.getSession().then(({ data }) => void aoMudarSessao(data.session))
      const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
        if (evento === "PASSWORD_RECOVERY") set({ definirSenha: true })
        if (evento === "INITIAL_SESSION" || evento === "TOKEN_REFRESHED" || evento === "USER_UPDATED") return
        // Não chamar o Supabase dentro do callback (evita travamento); adia um tique
        setTimeout(() => void aoMudarSessao(sessao), 0)
      })
      return () => data.subscription.unsubscribe()
    },

    escolherIgreja: async (id) => {
      salvarIgreja(id)
      set({ igrejaId: id, papel: papelNa(id), criancas: [], checkins: [], eventos: [], lancamentos: [], membros: [] })
      if (id) {
        await get().carregar()
        assinarTempoReal()
      } else {
        canal?.unsubscribe()
      }
    },

    carregar: async () => {
      const id = get().igrejaId
      const papel = get().papel
      if (!id) return
      set({ carregando: true })
      try {
        const tarefas: PromiseLike<unknown>[] = [
          supabase.from("criancas").select(SELECT_CRIANCA).eq("igreja_id", id).order("nome").then(({ data, error }) => {
            if (error) falhou(error)
            set({ criancas: (data as LinhaCrianca[]).map(paraCrianca) })
          }),
          carregarCheckins(),
          carregarEventos(),
        ]
        if (papel === "admin" || papel === "desenvolvedor") {
          const desde = isoData(new Date(hoje().getFullYear(), hoje().getMonth() - 11, 1))
          tarefas.push(
            supabase.from("lancamentos").select("*").eq("igreja_id", id).gte("data", desde).order("data", { ascending: false }).then(({ data, error }) => {
              if (error) falhou(error)
              set({ lancamentos: (data as LinhaLancamento[]).map(paraLancamento) })
            }),
            carregarMembros(),
          )
        }
        await Promise.all(tarefas)
      } finally {
        set({ carregando: false })
      }
    },

    sair: async () => {
      salvarIgreja(null)
      await supabase.auth.signOut()
    },

    salvarSenha: async (senha) => {
      const { error } = await supabase.auth.updateUser({ password: senha })
      if (error) falhou(error)
      const id = get().sessao?.user.id
      if (id) await supabase.from("perfis").update({ precisa_senha: false }).eq("id", id)
      set((s) => ({ definirSenha: false, perfil: s.perfil ? { ...s.perfil, precisa_senha: false } : s.perfil }))
      // limpa o endereço do link de convite
      window.history.replaceState(null, "", window.location.pathname)
    },

    addCrianca: async (c) => {
      const igrejaId = igreja()
      const cor = CORES[get().criancas.length % CORES.length]
      const { data, error } = await supabase
        .from("criancas")
        .insert({ igreja_id: igrejaId, nome: c.nome, nascimento: c.nascimento, alergias: c.alergias, observacoes: c.observacoes, cor })
        .select("id")
        .single()
      if (error) falhou(error)
      if (c.responsaveis.length) {
        const { error: e2 } = await supabase.from("responsaveis").insert(
          c.responsaveis.map((r) => ({ igreja_id: igrejaId, crianca_id: data.id, nome: r.nome, parentesco: r.parentesco, telefone: r.telefone, email: r.email || null })),
        )
        if (e2) falhou(e2)
      }
      const { data: nova, error: e3 } = await supabase.from("criancas").select(SELECT_CRIANCA).eq("id", data.id).single()
      if (e3) falhou(e3)
      const crianca = paraCrianca(nova as LinhaCrianca)
      set((s) => ({ criancas: [...s.criancas, crianca].sort((a, b) => a.nome.localeCompare(b.nome)) }))
      return crianca
    },

    addResponsavel: async (criancaId, r) => {
      const { error } = await supabase.from("responsaveis").insert({
        igreja_id: igreja(), crianca_id: criancaId, nome: r.nome, parentesco: r.parentesco, telefone: r.telefone, email: r.email || null,
      })
      if (error) falhou(error)
      const { data, error: e2 } = await supabase.from("criancas").select(SELECT_CRIANCA).eq("id", criancaId).single()
      if (e2) falhou(e2)
      const atualizada = paraCrianca(data as LinhaCrianca)
      set((s) => ({ criancas: s.criancas.map((c) => (c.id === criancaId ? atualizada : c)) }))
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
      const { data, error } = await supabase.from("eventos").insert({ ...e, igreja_id: igreja() }).select("*").single()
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
        .insert({ ...l, igreja_id: igreja(), criado_por: get().sessao?.user.id })
        .select("*")
        .single()
      if (error) falhou(error)
      set((s) => ({ lancamentos: [paraLancamento(data as LinhaLancamento), ...s.lancamentos] }))
    },

    convidar: async ({ email, nome, papel }) => {
      const { data, error } = await supabase.functions.invoke("convidar", {
        body: { igreja_id: igreja(), email, nome, papel, redirect_to: window.location.origin },
      })
      if (error) {
        // a função devolve { erro } com a mensagem em português
        const ctx = (error as { context?: Response }).context
        const corpo = ctx && typeof ctx.json === "function" ? await ctx.json().catch(() => null) : null
        throw new Error(corpo?.erro ?? error.message)
      }
      const p = get().papel
      if (p === "admin" || p === "desenvolvedor") await carregarMembros()
      return data as ResultadoConvite
    },

    mudarPapel: async (membroId, papel) => {
      const { error } = await supabase.from("membros").update({ papel }).eq("id", membroId)
      if (error) falhou(error)
      set((s) => ({ membros: s.membros.map((m) => (m.id === membroId ? { ...m, papel } : m)) }))
    },

    removerAcesso: async (membroId) => {
      const { error } = await supabase.from("membros").delete().eq("id", membroId)
      if (error) falhou(error)
      set((s) => ({ membros: s.membros.filter((m) => m.id !== membroId) }))
    },

    criarIgreja: async (nome, cidade) => {
      const { data, error } = await supabase.from("igrejas").insert({ nome, cidade }).select("id, nome, cidade").single()
      if (error) falhou(error)
      const nova = data as Igreja
      set((s) => ({ igrejas: [...s.igrejas, nova].sort((a, b) => a.nome.localeCompare(b.nome)) }))
      return nova
    },
  }
})

export const useEquipe = () => useApp((s) => s.papel === "desenvolvedor" || s.papel === "admin" || s.papel === "equipe")
export const useAdmin = () => useApp((s) => s.papel === "desenvolvedor" || s.papel === "admin")
export const useIgrejaAtual = () => useApp((s) => s.igrejas.find((i) => i.id === s.igrejaId) ?? null)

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
