import { useMemo } from "react"
import { create } from "zustand"
import type { RealtimeChannel, Session } from "@supabase/supabase-js"
import { supabase, tipoLinkInicial } from "./supabase"
import { addDias, hoje, isoData } from "./format"
import { CORES } from "./seed"
import type { Celebracao, Checkin, Crianca, Evento, Igreja, Lancamento, Membro, Ocorrencia, Papel, PapelIgreja, Perfil, Responsavel, ResultadoConvite, Sala, TipoOcorrencia } from "./types"

type LinhaResp = { id: string; nome: string; parentesco: string; telefone: string; email: string | null; usuario_id: string | null; foto: string | null }
type LinhaCrianca = {
  id: string; nome: string; nascimento: string; alergias: string; observacoes: string; cor: string
  genero: Crianca["genero"]; diagnostico: string; foto: string | null; sala_id: string | null; responsaveis: LinhaResp[]
}
type LinhaCheckin = {
  id: string; crianca_id: string; codigo: string; sala: string; sala_id: string | null; entrada: string; saida: string | null; retirado_por: string | null
  celebracao_id: string | null; observacao: string; saida_manual: boolean; motivo_saida: string | null; registrado_nome: string | null; entregue_nome: string | null
}
type LinhaCelebracao = { id: string; titulo: string; sala: string; sala_id: string | null; inicio: string; fim: string; fechada_em: string | null }
type LinhaSala = {
  id: string; nome: string; idade_min_meses: number; idade_max_meses: number; capacidade: number | null
  cor: string; local: string; descricao: string; ativa: boolean; ordem: number
}
type LinhaOcorrencia = { id: string; crianca_id: string; checkin_id: string | null; tipo: TipoOcorrencia; descricao: string; autor_nome: string | null; criado_por: string | null; criado_em: string }
type LinhaEvento = { id: string; titulo: string; data: string; hora: string; local: string; tipo: Evento["tipo"]; vagas: number; inscritos: number }
type LinhaLancamento = { id: string; data: string; descricao: string; categoria: string; tipo: Lancamento["tipo"]; valor: number | string }

const paraResp = (r: LinhaResp): Responsavel => ({ id: r.id, nome: r.nome, parentesco: r.parentesco, telefone: r.telefone, email: r.email, usuarioId: r.usuario_id, foto: r.foto })
const paraCrianca = (r: LinhaCrianca): Crianca => ({
  id: r.id, nome: r.nome, nascimento: r.nascimento, alergias: r.alergias, observacoes: r.observacoes, cor: r.cor,
  genero: r.genero ?? "", diagnostico: r.diagnostico ?? "", foto: r.foto, salaId: r.sala_id ?? null,
  responsaveis: (r.responsaveis ?? []).map(paraResp),
})
const paraCheckin = (r: LinhaCheckin): Checkin => ({
  id: r.id, criancaId: r.crianca_id, codigo: r.codigo, sala: r.sala, salaId: r.sala_id ?? null, entrada: r.entrada,
  saida: r.saida ?? undefined, retiradoPor: r.retirado_por ?? undefined,
  celebracaoId: r.celebracao_id, observacao: r.observacao ?? "", saidaManual: !!r.saida_manual, motivoSaida: r.motivo_saida,
  registradoNome: r.registrado_nome, entregueNome: r.entregue_nome,
})
const paraCelebracao = (r: LinhaCelebracao): Celebracao => ({ id: r.id, titulo: r.titulo, sala: r.sala, salaId: r.sala_id, inicio: r.inicio, fim: r.fim, fechadaEm: r.fechada_em })
const paraSala = (r: LinhaSala): Sala => ({
  id: r.id, nome: r.nome, idadeMinMeses: r.idade_min_meses, idadeMaxMeses: r.idade_max_meses, capacidade: r.capacidade,
  cor: r.cor, local: r.local, descricao: r.descricao, ativa: r.ativa, ordem: r.ordem,
})
const deSala = (x: Partial<Sala>) => {
  const r: Record<string, unknown> = {}
  if (x.nome !== undefined) r.nome = x.nome
  if (x.idadeMinMeses !== undefined) r.idade_min_meses = x.idadeMinMeses
  if (x.idadeMaxMeses !== undefined) r.idade_max_meses = x.idadeMaxMeses
  if (x.capacidade !== undefined) r.capacidade = x.capacidade
  if (x.cor !== undefined) r.cor = x.cor
  if (x.local !== undefined) r.local = x.local
  if (x.descricao !== undefined) r.descricao = x.descricao
  if (x.ativa !== undefined) r.ativa = x.ativa
  if (x.ordem !== undefined) r.ordem = x.ordem
  return r
}
const paraOcorrencia = (r: LinhaOcorrencia): Ocorrencia => ({
  id: r.id, criancaId: r.crianca_id, checkinId: r.checkin_id, tipo: r.tipo, descricao: r.descricao, autor: r.autor_nome, criadoPor: r.criado_por, criadoEm: r.criado_em,
})
const paraEvento = ({ id, titulo, data, hora, local, tipo, vagas, inscritos }: LinhaEvento): Evento => ({ id, titulo, data, hora: hora.slice(0, 5), local, tipo, vagas, inscritos })
const paraLancamento = ({ id, data, descricao, categoria, tipo, valor }: LinhaLancamento): Lancamento => ({ id, data, descricao, categoria, tipo, valor: Number(valor) })

const SELECT_CRIANCA = "id, nome, nascimento, alergias, observacoes, cor, genero, diagnostico, foto, sala_id, responsaveis(id, nome, parentesco, telefone, email, usuario_id, foto)"
const CHAVE_IGREJA = "aprisco-igreja"
const SELECT_IGREJA = "id, nome, cidade, telefone, endereco, tipos_evento, categorias_entrada, categorias_saida, exigir_celebracao, bloquear_sala_lotada, permitir_saida_manual"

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
  celebracoes: Celebracao[]
  ocorrencias: Ocorrencia[]
  salas: Sala[]
  /** caminho da foto -> endereço temporário assinado */
  fotos: Record<string, string>

  iniciar: () => () => void
  escolherIgreja: (id: string | null) => Promise<void>
  carregar: () => Promise<void>
  sair: () => Promise<void>
  salvarSenha: (senha: string) => Promise<void>

  addCrianca: (c: Omit<Crianca, "id" | "cor" | "foto">) => Promise<Crianca>
  addResponsavel: (criancaId: string, r: Responsavel) => Promise<void>
  fazerCheckin: (criancaId: string, observacao?: string, salaId?: string) => Promise<Checkin>
  fazerSaida: (checkinId: string, codigo: string, retiradoPor: string) => Promise<void>
  addEvento: (e: Omit<Evento, "id" | "inscritos">) => Promise<void>
  inscrever: (eventoId: string) => Promise<void>
  addLancamento: (l: Omit<Lancamento, "id">) => Promise<void>

  salvarCrianca: (id: string, campos: Partial<Pick<Crianca, "nome" | "nascimento" | "alergias" | "observacoes" | "genero" | "diagnostico" | "salaId">>) => Promise<void>
  enviarFoto: (tipo: "c" | "r", id: string, arquivo: Blob) => Promise<void>
  abrirCelebracoes: (d: { titulo: string; inicio: string; fim: string; salas: string[] }) => Promise<void>
  salvarIgreja: (campos: Partial<Omit<Igreja, "id">>) => Promise<void>
  salvarSala: (sala: Partial<Sala> & { id?: string }) => Promise<void>
  removerSala: (id: string) => Promise<void>
  reordenarSalas: (ids: string[]) => Promise<void>
  fecharCelebracoes: (ids: string[]) => Promise<void>
  fazerSaidaManual: (checkinId: string, retiradoPor: string, motivo: string) => Promise<void>
  anotarCheckin: (checkinId: string, observacao: string) => Promise<void>
  addOcorrencia: (d: { criancaId: string; checkinId?: string | null; tipo: TipoOcorrencia; descricao: string }) => Promise<void>
  removerOcorrencia: (id: string) => Promise<void>
  historicoCrianca: (criancaId: string) => Promise<{ checkins: Checkin[]; ocorrencias: Ocorrencia[] }>
  checkinsDaCelebracao: (celebracaoId: string) => Promise<Checkin[]>

  convidar: (dados: { email: string; nome: string; papel: PapelIgreja }) => Promise<ResultadoConvite>
  mudarPapel: (membroId: string, papel: PapelIgreja) => Promise<void>
  removerAcesso: (membroId: string) => Promise<void>
  criarIgreja: (nome: string, cidade: string) => Promise<Igreja>
  contarIgreja: (id: string) => Promise<{ criancas: number; membros: number; eventos: number; lancamentos: number }>
  excluirIgreja: (id: string) => Promise<void>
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
  async function carregarCelebracoes() {
    const id = get().igrejaId
    if (!id || get().papel === "responsavel") return
    const desde = new Date(Date.now() - 45 * 86400_000).toISOString()
    const { data, error } = await supabase.from("celebracoes").select("id, titulo, sala, inicio, fim, fechada_em").eq("igreja_id", id)
      .or(`fechada_em.is.null,inicio.gte.${desde}`).order("inicio", { ascending: false }).limit(200)
    if (error) falhou(error)
    set({ celebracoes: (data as LinhaCelebracao[]).map(paraCelebracao) })
  }
  async function carregarSalas() {
    const id = get().igrejaId
    if (!id) return
    const { data, error } = await supabase.from("salas").select("*").eq("igreja_id", id).order("ordem").order("idade_min_meses")
    if (error) falhou(error)
    set({ salas: (data as LinhaSala[]).map(paraSala) })
  }
  async function carregarOcorrencias() {
    const id = get().igrejaId
    if (!id) return
    const desde = new Date(Date.now() - 60 * 86400_000).toISOString()
    const { data, error } = await supabase.from("ocorrencias").select("*").eq("igreja_id", id).gte("criado_em", desde).order("criado_em", { ascending: false }).limit(300)
    if (error) falhou(error)
    set({ ocorrencias: (data as LinhaOcorrencia[]).map(paraOcorrencia) })
  }
  /** Gera endereços temporários para as fotos que ainda não têm */
  async function assinarFotos(caminhos: (string | null | undefined)[]) {
    const faltam = [...new Set(caminhos.filter((c): c is string => !!c && !get().fotos[c]))]
    if (!faltam.length) return
    const { data } = await supabase.storage.from("fotos").createSignedUrls(faltam, 6 * 3600)
    if (!data) return
    const novas: Record<string, string> = {}
    for (const d of data) if (d.signedUrl && d.path) novas[d.path] = d.signedUrl
    set((s) => ({ fotos: { ...s.fotos, ...novas } }))
  }
  const caminhosDe = (cs: Crianca[]) => cs.flatMap((c) => [c.foto, ...c.responsaveis.map((r) => r.foto)])
  async function recarregarCrianca(criancaId: string) {
    const { data, error } = await supabase.from("criancas").select(SELECT_CRIANCA).eq("id", criancaId).single()
    if (error) falhou(error)
    const atualizada = paraCrianca(data as LinhaCrianca)
    set((s) => ({ criancas: s.criancas.map((c) => (c.id === criancaId ? atualizada : c)) }))
    await assinarFotos(caminhosDe([atualizada]))
    return atualizada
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
      .on("postgres_changes", { event: "*", schema: "public", table: "celebracoes", filter: filtro }, () => void carregarCelebracoes())
      .on("postgres_changes", { event: "*", schema: "public", table: "ocorrencias", filter: filtro }, () => void carregarOcorrencias())
      .on("postgres_changes", { event: "*", schema: "public", table: "salas", filter: filtro }, () => void carregarSalas())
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
      set({ perfil: null, igrejas: [], vinculos: [], igrejaId: null, papel: null, criancas: [], checkins: [], eventos: [], lancamentos: [], membros: [], celebracoes: [], ocorrencias: [], salas: [], fotos: {}, pronto: true, definirSenha: false })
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
      supabase.from("igrejas").select(SELECT_IGREJA).order("nome"),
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
    celebracoes: [],
    ocorrencias: [],
    salas: [],
    fotos: {},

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
      set({ igrejaId: id, papel: papelNa(id), criancas: [], checkins: [], eventos: [], lancamentos: [], membros: [], celebracoes: [], ocorrencias: [], salas: [] })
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
            const criancas = (data as LinhaCrianca[]).map(paraCrianca)
            set({ criancas })
            void assinarFotos(caminhosDe(criancas))
          }),
          carregarCheckins(),
          carregarEventos(),
          carregarCelebracoes(),
          carregarOcorrencias(),
          carregarSalas(),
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
        .insert({ igreja_id: igrejaId, nome: c.nome, nascimento: c.nascimento, alergias: c.alergias, observacoes: c.observacoes, genero: c.genero, diagnostico: c.diagnostico, cor })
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
      await recarregarCrianca(criancaId)
    },

    salvarCrianca: async (id, campos) => {
      const { salaId, ...resto } = campos
      const { error } = await supabase.from("criancas").update(salaId === undefined ? resto : { ...resto, sala_id: salaId }).eq("id", id)
      if (error) falhou(error)
      await recarregarCrianca(id)
    },

    enviarFoto: async (tipo, id, arquivo) => {
      const caminho = `${igreja()}/${tipo}/${id}.jpg`
      const { error } = await supabase.storage.from("fotos").upload(caminho, arquivo, { upsert: true, contentType: "image/jpeg" })
      if (error) falhou(error)
      const tabela = tipo === "c" ? "criancas" : "responsaveis"
      const { error: e2 } = await supabase.from(tabela).update({ foto: caminho }).eq("id", id)
      if (e2) falhou(e2)
      // a foto mudou: descarta o endereço antigo
      set((s) => { const f = { ...s.fotos }; delete f[caminho]; return { fotos: f } })
      const criancaId = tipo === "c" ? id : get().criancas.find((c) => c.responsaveis.some((r) => r.id === id))?.id
      if (criancaId) await recarregarCrianca(criancaId)
    },

    abrirCelebracoes: async ({ titulo, inicio, fim, salas }) => {
      const igrejaId = igreja()
      const { error } = await supabase.from("celebracoes").insert(
        // o nome da sala é preenchido pelo banco a partir de sala_id
        salas.map((salaId) => ({ igreja_id: igrejaId, titulo, sala: "", sala_id: salaId, inicio, fim, criado_por: get().sessao?.user.id })),
      )
      if (error) falhou(error)
      await carregarCelebracoes()
    },

    salvarIgreja: async (campos) => {
      const id = igreja()
      const { data, error } = await supabase.from("igrejas").update(campos).eq("id", id).select(SELECT_IGREJA).single()
      if (error) falhou(error)
      set((s) => ({ igrejas: s.igrejas.map((i) => (i.id === id ? (data as Igreja) : i)) }))
    },

    salvarSala: async ({ id, ...campos }) => {
      if (id) {
        const { error } = await supabase.from("salas").update(deSala(campos)).eq("id", id)
        if (error) falhou(error)
      } else {
        const ordem = Math.max(-1, ...get().salas.map((s) => s.ordem)) + 1
        const { error } = await supabase.from("salas").insert({ ...deSala(campos), ordem, igreja_id: igreja() })
        if (error) falhou(error)
      }
      await carregarSalas()
    },

    removerSala: async (id) => {
      const { error } = await supabase.from("salas").delete().eq("id", id)
      if (error) falhou(error)
      set((s) => ({ salas: s.salas.filter((x) => x.id !== id) }))
    },

    reordenarSalas: async (ids) => {
      set((s) => ({ salas: ids.map((id, i) => ({ ...s.salas.find((x) => x.id === id)!, ordem: i })) }))
      const r = await Promise.all(ids.map((id, i) => supabase.from("salas").update({ ordem: i }).eq("id", id)))
      const erro = r.find((x) => x.error)?.error
      if (erro) { await carregarSalas(); falhou(erro) }
    },

    fecharCelebracoes: async (ids) => {
      const { error } = await supabase.from("celebracoes").update({ fechada_em: new Date().toISOString() }).in("id", ids).is("fechada_em", null)
      if (error) falhou(error)
      await carregarCelebracoes()
    },

    fazerSaidaManual: async (checkinId, retiradoPor, motivo) => {
      const { data, error } = await supabase.rpc("fazer_saida_manual", { p_checkin: checkinId, p_retirado_por: retiradoPor, p_motivo: motivo })
      if (error) falhou(error)
      const k = paraCheckin(data as LinhaCheckin)
      set((s) => ({ checkins: s.checkins.map((x) => (x.id === k.id ? k : x)) }))
    },

    anotarCheckin: async (checkinId, observacao) => {
      const { data, error } = await supabase.rpc("anotar_checkin", { p_checkin: checkinId, p_observacao: observacao })
      if (error) falhou(error)
      const k = paraCheckin(data as LinhaCheckin)
      set((s) => ({ checkins: s.checkins.map((x) => (x.id === k.id ? k : x)) }))
    },

    addOcorrencia: async ({ criancaId, checkinId, tipo, descricao }) => {
      const { data, error } = await supabase.from("ocorrencias")
        .insert({ crianca_id: criancaId, checkin_id: checkinId ?? null, tipo, descricao, igreja_id: igreja() }).select("*").single()
      if (error) falhou(error)
      const o = paraOcorrencia(data as LinhaOcorrencia)
      set((s) => ({ ocorrencias: [o, ...s.ocorrencias.filter((x) => x.id !== o.id)] }))
    },

    removerOcorrencia: async (id) => {
      const { error } = await supabase.from("ocorrencias").delete().eq("id", id)
      if (error) falhou(error)
      set((s) => ({ ocorrencias: s.ocorrencias.filter((x) => x.id !== id) }))
    },

    historicoCrianca: async (criancaId) => {
      const [k, o] = await Promise.all([
        supabase.from("checkins").select("*").eq("crianca_id", criancaId).order("entrada", { ascending: false }).limit(60),
        supabase.from("ocorrencias").select("*").eq("crianca_id", criancaId).order("criado_em", { ascending: false }).limit(100),
      ])
      if (k.error) falhou(k.error)
      if (o.error) falhou(o.error)
      return { checkins: (k.data as LinhaCheckin[]).map(paraCheckin), ocorrencias: (o.data as LinhaOcorrencia[]).map(paraOcorrencia) }
    },

    checkinsDaCelebracao: async (celebracaoId) => {
      const { data, error } = await supabase.from("checkins").select("*").eq("celebracao_id", celebracaoId).order("entrada")
      if (error) falhou(error)
      return (data as LinhaCheckin[]).map(paraCheckin)
    },

    fazerCheckin: async (criancaId, observacao = "", salaId) => {
      const { data, error } = await supabase.rpc("fazer_checkin", { p_crianca: criancaId, p_observacao: observacao, p_sala: salaId ?? null })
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
      const { data, error } = await supabase.from("igrejas").insert({ nome, cidade }).select(SELECT_IGREJA).single()
      if (error) falhou(error)
      const nova = data as Igreja
      set((s) => ({ igrejas: [...s.igrejas, nova].sort((a, b) => a.nome.localeCompare(b.nome)) }))
      return nova
    },

    contarIgreja: async (id) => {
      const contar = async (tabela: string) => {
        const { count, error } = await supabase.from(tabela).select("id", { count: "exact", head: true }).eq("igreja_id", id)
        if (error) falhou(error)
        return count ?? 0
      }
      const [criancas, membros, eventos, lancamentos] = await Promise.all(["criancas", "membros", "eventos", "lancamentos"].map(contar))
      return { criancas, membros, eventos, lancamentos }
    },

    excluirIgreja: async (id) => {
      // fotos primeiro: o banco apaga o resto em cascata, mas não o armazenamento
      for (const pasta of ["c", "r"]) {
        for (;;) {
          const { data, error } = await supabase.storage.from("fotos").list(`${id}/${pasta}`, { limit: 100 })
          if (error) falhou(error)
          if (!data?.length) break
          const { error: e2 } = await supabase.storage.from("fotos").remove(data.map((f) => `${id}/${pasta}/${f.name}`))
          if (e2) falhou(e2)
          if (data.length < 100) break
        }
      }
      const { data, error } = await supabase.from("igrejas").delete().eq("id", id).select("id")
      if (error) falhou(error)
      if (!data?.length) throw new Error("Somente o desenvolvedor pode excluir uma igreja.")
      set((s) => ({ igrejas: s.igrejas.filter((i) => i.id !== id), vinculos: s.vinculos.filter((v) => v.igreja_id !== id) }))
      if (get().igrejaId === id) await get().escolherIgreja(null)
    },
  }
})

export const useEquipe = () => useApp((s) => s.papel === "desenvolvedor" || s.papel === "admin" || s.papel === "equipe")
export const useAdmin = () => useApp((s) => s.papel === "desenvolvedor" || s.papel === "admin")
export const useIgrejaAtual = () => useApp((s) => s.igrejas.find((i) => i.id === s.igrejaId) ?? null)
/** Salas ativas na ordem configurada */
export function useSalasAtivas() {
  const salas = useApp((s) => s.salas)
  return useMemo(() => salas.filter((x) => x.ativa).sort((a, b) => a.ordem - b.ordem), [salas])
}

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
