import { useMemo } from "react"
import { create } from "zustand"
import type { RealtimeChannel, Session } from "@supabase/supabase-js"
import { mensagemErro, sessaoGuardada, supabase, linkInicial } from "./supabase"
import { addDias, hoje, isoData, salaDaCrianca } from "./format"
import { apagarCopiasDe, ehErroDeRede, gerarCodigo, gravarFila, gravarLocal, lerFila, lerLocal, limite, novoId, type OperacaoPendente } from "./local"
import { esquecerFoto, esquecerTodasFotos, fotoGuardada, guardarAosPoucos } from "./fotosLocal"
import { datasDaSerie, type Ocorrencia as OcorrenciaAgenda } from "./agenda"
import { CORES } from "./seed"
import type { Celebracao, Checkin, Crianca, Evento, Igreja, Lancamento, Local, Membro, Ocorrencia, Papel, PapelIgreja, Perfil, Responsavel, ResultadoConvite, Sala, TipoOcorrencia } from "./types"

type LinhaPessoa = { id: string; nome: string; telefone: string | null; email: string | null; usuario_id: string | null; foto: string | null }
type LinhaResp = { id: string; parentesco: string; pessoa: LinhaPessoa }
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
type LinhaEvento = {
  id: string; titulo: string; data: string; hora: string; hora_fim: string | null; dia_todo: boolean; local: string; local_id: string | null
  tipo: Evento["tipo"]; descricao: string | null; vagas: number; inscritos: number; repetir: Evento["repetir"]; intervalo: number
  dias_semana: number[] | null; mensal_por: Evento["mensalPor"]; repetir_ate: string | null; repetir_vezes: number | null
  excecoes: string[] | null; serie_id: string | null; data_original: string | null
}
type LinhaLocal = { id: string; nome: string; descricao: string | null; capacidade: number | null; cor: string; ativo: boolean; ordem: number }
type LinhaLancamento = { id: string; data: string; descricao: string; categoria: string; tipo: Lancamento["tipo"]; valor: number | string }

const paraResp = ({ id, parentesco, pessoa: p }: LinhaResp): Responsavel => ({
  id, pessoaId: p.id, parentesco, nome: p.nome, telefone: p.telefone ?? "", email: p.email, usuarioId: p.usuario_id, foto: p.foto,
})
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
const paraEvento = (r: LinhaEvento): Evento => ({
  id: r.id, titulo: r.titulo, data: r.data, hora: r.hora.slice(0, 5), horaFim: r.hora_fim ? r.hora_fim.slice(0, 5) : null, diaTodo: !!r.dia_todo,
  local: r.local, localId: r.local_id, tipo: r.tipo, descricao: r.descricao ?? "", vagas: r.vagas, inscritos: r.inscritos,
  repetir: r.repetir ?? "nao", intervalo: r.intervalo ?? 1, diasSemana: r.dias_semana, mensalPor: r.mensal_por ?? "dia",
  repetirAte: r.repetir_ate, repetirVezes: r.repetir_vezes, excecoes: r.excecoes ?? [], serieId: r.serie_id, dataOriginal: r.data_original,
})
/** Campos que o formulário de evento edita */
export type DadosEvento = Omit<Evento, "id" | "inscritos" | "excecoes" | "serieId" | "dataOriginal">
export type ModoSerie = "este" | "seguintes" | "todos"
const deEvento = (e: DadosEvento) => ({
  titulo: e.titulo.trim(), data: e.data, hora: e.diaTodo ? "00:00" : e.hora, hora_fim: e.diaTodo ? null : e.horaFim || null, dia_todo: e.diaTodo,
  local: e.local.trim(), local_id: e.localId, tipo: e.tipo, descricao: e.descricao.trim() || null, vagas: e.vagas,
  repetir: e.repetir, intervalo: e.intervalo, dias_semana: e.repetir === "semanal" ? e.diasSemana : null, mensal_por: e.mensalPor,
  repetir_ate: e.repetir === "nao" ? null : e.repetirAte, repetir_vezes: e.repetir === "nao" || e.repetirAte ? null : e.repetirVezes,
})
const paraLocal = (r: LinhaLocal): Local => ({ id: r.id, nome: r.nome, descricao: r.descricao ?? "", capacidade: r.capacidade, cor: r.cor, ativo: r.ativo, ordem: r.ordem })
/** yyyy-mm-dd -> data local */
const dataDe = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d) }
const paraLancamento = ({ id, data, descricao, categoria, tipo, valor }: LinhaLancamento): Lancamento => ({ id, data, descricao, categoria, tipo, valor: Number(valor) })

const SELECT_CRIANCA = "id, nome, nascimento, alergias, observacoes, cor, genero, diagnostico, foto, sala_id, responsaveis(id, parentesco, pessoa:pessoas(id, nome, telefone, email, usuario_id, foto))"
const CHAVE_IGREJA = "aprisco-igreja"
const SELECT_IGREJA = "id, nome, cidade, telefone, endereco, tipos_evento, categorias_entrada, categorias_saida, exigir_celebracao, bloquear_sala_lotada, permitir_saida_manual"

/** Dados de uma igreja guardados no aparelho */
const CAMPOS_IGREJA = ["criancas", "checkins", "eventos", "lancamentos", "membros", "celebracoes", "ocorrencias", "salas", "locais"] as const
type CopiaIgreja = { criancas: Crianca[]; checkins: Checkin[]; eventos: Evento[]; lancamentos: Lancamento[]; membros: Membro[]; celebracoes: Celebracao[]; ocorrencias: Ocorrencia[]; salas: Sala[]; locais: Local[] }
type CopiaBase = { perfil: Perfil; vinculos: { igreja_id: string; papel: PapelIgreja }[]; igrejas: Igreja[] }
const DADOS_VAZIOS: CopiaIgreja = { criancas: [], checkins: [], eventos: [], lancamentos: [], membros: [], celebracoes: [], ocorrencias: [], salas: [], locais: [] }
const chaveBase = (usuario: string) => `base:${usuario}`
const chaveIgreja = (usuario: string, igreja: string) => `igreja:${usuario}:${igreja}`

/** Check-in como fica na tela enquanto não chega no servidor */
function checkinLocal(op: Extract<OperacaoPendente, { tipo: "checkin" }>): Checkin {
  return {
    id: op.checkinId, criancaId: op.criancaId, codigo: op.codigo, sala: op.sala, salaId: op.salaId, entrada: op.quando, celebracaoId: null,
    observacao: op.observacao, saidaManual: false, motivoSaida: null, registradoNome: op.registradoNome, entregueNome: null, pendente: true,
  }
}

/** Põe por cima da lista do servidor o que foi feito aqui sem internet e ainda não foi enviado */
function aplicarFila(lista: Checkin[], fila: OperacaoPendente[], igrejaId: string | null): Checkin[] {
  const minhas = fila.filter((op) => op.igrejaId === igrejaId)
  if (!minhas.length) return lista
  const porId = new Map(lista.map((k) => [k.id, k]))
  for (const op of minhas) {
    const k = porId.get(op.checkinId)
    if (op.tipo === "checkin") {
      if (!k) porId.set(op.checkinId, checkinLocal(op))
    } else if (k && (!k.saida || k.pendente)) {
      porId.set(op.checkinId, {
        ...k, saida: op.quando, retiradoPor: op.retiradoPor, saidaManual: op.tipo === "saidaManual",
        motivoSaida: op.tipo === "saidaManual" ? op.motivo : null, pendente: true,
      })
    }
  }
  return [...porId.values()].sort((a, b) => a.entrada.localeCompare(b.entrada))
}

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
  /** acabou de criar a conta pelo convite: mostra a tela final (como entrar da próxima vez e instalar o app) */
  boasVindas: boolean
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
  locais: Local[]
  /** caminho da foto -> endereço para mostrar (guardada no aparelho ou temporário assinado) */
  fotos: Record<string, string>
  /** conseguiu falar com o servidor da última vez? (sem internet, o app segue com os dados guardados) */
  online: boolean
  /** check-ins e saídas feitos sem internet, esperando para enviar */
  fila: OperacaoPendente[]

  iniciar: () => () => void
  escolherIgreja: (id: string | null) => Promise<void>
  carregar: () => Promise<void>
  sair: () => Promise<void>
  salvarSenha: (senha: string) => Promise<void>
  /** envia o que foi feito sem internet */
  sincronizar: () => Promise<void>
  /** tira da fila algo que o servidor recusou (e desfaz na tela) */
  descartarPendente: (id: string) => Promise<void>
  /** tenta de novo o que o servidor tinha recusado */
  reenviarPendentes: () => Promise<void>

  addCrianca: (c: Omit<Crianca, "id" | "cor" | "foto">) => Promise<Crianca>
  /** com pessoaId: liga alguém já cadastrado (ex.: o avô que já busca o irmão); sem: cadastra a pessoa. Devolve o id da pessoa */
  addResponsavel: (criancaId: string, r: Responsavel) => Promise<string>
  /** tira a pessoa da lista desta criança (se não busca mais ninguém, sai do cadastro) */
  removerResponsavel: (criancaId: string, responsavelId: string) => Promise<void>
  fazerCheckin: (criancaId: string, observacao?: string, salaId?: string) => Promise<Checkin>
  fazerSaida: (checkinId: string, codigo: string, retiradoPor: string) => Promise<void>
  /** cria (sem alvo) ou altera um dia / uma série conforme o modo */
  salvarEvento: (dados: DadosEvento, alvo?: { ocorrencia: OcorrenciaAgenda; modo: ModoSerie }) => Promise<void>
  excluirEvento: (ocorrencia: OcorrenciaAgenda, modo: ModoSerie) => Promise<void>
  inscrever: (ocorrencia: OcorrenciaAgenda) => Promise<void>
  salvarLocal: (local: Partial<Local> & { id?: string }) => Promise<void>
  removerLocal: (id: string) => Promise<void>
  reordenarLocais: (ids: string[]) => Promise<void>
  addLancamento: (l: Omit<Lancamento, "id">) => Promise<void>

  salvarCrianca: (id: string, campos: Partial<Pick<Crianca, "nome" | "nascimento" | "alergias" | "observacoes" | "genero" | "diagnostico" | "salaId">>) => Promise<void>
  enviarFoto: (tipo: "c" | "p", id: string, arquivo: Blob) => Promise<void>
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

  convidar: (dados: { email?: string; telefone?: string; nome: string; papel: PapelIgreja; novaSenha?: boolean }) => Promise<ResultadoConvite>
  /** primeiro acesso / meu perfil */
  salvarMeuPerfil: (dados: { nome: string; telefone: string; email: string; foto?: Blob | null }) => Promise<void>
  mudarPapel: (membroId: string, papel: PapelIgreja) => Promise<void>
  removerAcesso: (membroId: string) => Promise<void>
  criarIgreja: (nome: string, cidade: string) => Promise<Igreja>
  contarIgreja: (id: string) => Promise<{ criancas: number; membros: number; eventos: number; lancamentos: number }>
  excluirIgreja: (id: string) => Promise<void>
}

let canal: RealtimeChannel | null = null
/** caminhos de foto sendo buscados agora (evita pedir a mesma duas vezes) */
const fotosPedidas = new Set<string>()
let enviando = false
const quieto = (p: Promise<unknown>) => void p.catch(() => {})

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
    set((s) => ({ checkins: aplicarFila((data as LinhaCheckin[]).map(paraCheckin), s.fila, s.igrejaId) }))
  }
  async function carregarEventos() {
    const id = get().igrejaId
    if (!id) return
    // séries antigas continuam valendo, então vêm todas; eventos únicos, do último ano para cá
    const desde = isoData(addDias(hoje(), -400))
    const { data, error } = await supabase.from("eventos").select("*").eq("igreja_id", id).or(`repetir.neq.nao,data.gte.${desde}`).order("data").limit(5000)
    if (error) falhou(error)
    set({ eventos: (data as LinhaEvento[]).map(paraEvento) })
  }
  async function carregarLocais() {
    const id = get().igrejaId
    if (!id) return
    const { data, error } = await supabase.from("locais").select("*").eq("igreja_id", id).order("ordem").order("nome")
    if (error) falhou(error)
    set({ locais: (data as LinhaLocal[]).map(paraLocal) })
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
  /**
   * Fotos: primeiro as guardadas no aparelho (na hora, sem internet); as que faltam
   * (ou estão guardadas há muito tempo) vêm do servidor e ficam guardadas para a próxima vez.
   */
  async function assinarFotos(caminhos: (string | null | undefined)[]) {
    const faltam = [...new Set(caminhos.filter((c): c is string => !!c && !get().fotos[c] && !fotosPedidas.has(c)))]
    if (!faltam.length) return
    faltam.forEach((c) => fotosPedidas.add(c))
    try {
      const guardadas = await Promise.all(faltam.map(fotoGuardada))
      const daqui: Record<string, string> = {}
      const buscar: string[] = []
      faltam.forEach((c, i) => {
        const g = guardadas[i]
        if (g) daqui[c] = g.url
        if (!g || g.velha) buscar.push(c)
      })
      if (Object.keys(daqui).length) set((s) => ({ fotos: { ...s.fotos, ...daqui } }))
      if (!buscar.length || navigator.onLine === false) return
      const { data } = await supabase.storage.from("fotos").createSignedUrls(buscar, 6 * 3600)
      if (!data) return
      const novas: Record<string, string> = {}
      const guardar: [string, string][] = []
      for (const d of data) {
        if (!d.signedUrl || !d.path) continue
        guardar.push([d.path, d.signedUrl])
        if (!daqui[d.path]) novas[d.path] = d.signedUrl
      }
      if (Object.keys(novas).length) set((s) => ({ fotos: { ...s.fotos, ...novas } }))
      quieto(guardarAosPoucos(guardar))
    } finally {
      faltam.forEach((c) => fotosPedidas.delete(c))
    }
  }
  /** A foto mudou: esquece a guardada e o endereço antigo */
  function trocouFoto(caminho: string) {
    quieto(esquecerFoto(caminho))
    set((s) => { const f = { ...s.fotos }; delete f[caminho]; return { fotos: f } })
  }
  const caminhosDe = (cs: Crianca[]) => cs.flatMap((c) => [c.foto, ...c.responsaveis.map((r) => r.foto)])
  async function recarregarCrianca(criancaId: string) {
    const { data, error } = await supabase.from("criancas").select(SELECT_CRIANCA).eq("id", criancaId).single()
    if (error) falhou(error)
    const atualizada = paraCrianca(data as unknown as LinhaCrianca)
    set((s) => ({ criancas: s.criancas.map((c) => (c.id === criancaId ? atualizada : c)) }))
    await assinarFotos(caminhosDe([atualizada]))
    return atualizada
  }

  async function carregarMembros() {
    const id = get().igrejaId
    if (!id) return
    // com a situação de cada um (já entrou? completou o cadastro? quando entrou por último?)
    const { data, error } = await supabase.rpc("acessos_da_igreja", { p_igreja: id })
    if (error) falhou(error)
    const membros = (data ?? []) as Membro[]
    void assinarFotos(membros.map((m) => m.foto))
    set({ membros })
  }

  function assinarTempoReal() {
    canal?.unsubscribe()
    const id = get().igrejaId
    if (!id) return
    const filtro = `igreja_id=eq.${id}`
    canal = supabase
      .channel(`aprisco-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins", filter: filtro }, () => quieto(carregarCheckins()))
      .on("postgres_changes", { event: "*", schema: "public", table: "eventos", filter: filtro }, () => quieto(carregarEventos()))
      .on("postgres_changes", { event: "*", schema: "public", table: "celebracoes", filter: filtro }, () => quieto(carregarCelebracoes()))
      .on("postgres_changes", { event: "*", schema: "public", table: "ocorrencias", filter: filtro }, () => quieto(carregarOcorrencias()))
      .on("postgres_changes", { event: "*", schema: "public", table: "salas", filter: filtro }, () => quieto(carregarSalas()))
      .on("postgres_changes", { event: "*", schema: "public", table: "locais", filter: filtro }, () => quieto(carregarLocais()))
      .subscribe()
  }

  function papelNa(id: string | null): Papel | null {
    const { perfil, vinculos } = get()
    if (perfil?.desenvolvedor) return "desenvolvedor"
    return vinculos.find((v) => v.igreja_id === id)?.papel ?? null
  }

  const escolhaInicial = (lista: Igreja[]) => {
    const salva = lerIgrejaSalva()
    return lista.find((i) => i.id === salva)?.id ?? (lista.length === 1 ? lista[0].id : null)
  }
  const fotosDaTela = () => {
    const s = get()
    return [s.perfil?.foto, ...caminhosDe(s.criancas), ...s.membros.map((m) => m.foto)]
  }

  /**
   * Abre na hora com o que ficou guardado no aparelho da última vez (como o Field-Neo):
   * a tela aparece já cheia e o servidor só atualiza por baixo.
   */
  async function hidratar() {
    const guardada = sessaoGuardada()
    if (!guardada) return
    const usuario = guardada.user.id
    const [base, fila] = await Promise.all([lerLocal<CopiaBase>(chaveBase(usuario)), lerFila(usuario)])
    if (get().pronto) return // o servidor respondeu antes: fica com o dele
    if (!base?.perfil) { set({ fila }); return }
    const igrejaId = escolhaInicial(base.igrejas)
    const dados = igrejaId ? await lerLocal<CopiaIgreja>(chaveIgreja(usuario, igrejaId)) : undefined
    if (get().pronto) return
    set({
      sessao: guardada, perfil: base.perfil, vinculos: base.vinculos, igrejas: base.igrejas, fila, igrejaId,
      ...DADOS_VAZIOS, ...dados,
      definirSenha: !!base.perfil.precisa_senha || base.perfil.cadastro_completo === false,
    })
    set((s) => ({ papel: papelNa(igrejaId), checkins: aplicarFila(s.checkins, fila, igrejaId), pronto: true }))
    void assinarFotos(fotosDaTela())
  }

  /** Troca os dados da tela para os de outra igreja (os guardados, se houver, aparecem na hora) */
  async function mostrarIgreja(igrejaId: string | null) {
    const usuario = get().sessao?.user.id
    const copia = igrejaId && usuario ? await lerLocal<CopiaIgreja>(chaveIgreja(usuario, igrejaId)) : undefined
    set((s) => ({ igrejaId, papel: papelNa(igrejaId), ...DADOS_VAZIOS, ...copia, checkins: aplicarFila(copia?.checkins ?? [], s.fila, igrejaId) }))
    void assinarFotos(fotosDaTela())
  }

  async function aoMudarSessao(sessao: Session | null) {
    if (!sessao) {
      canal?.unsubscribe()
      canal = null
      set({ sessao: null, perfil: null, igrejas: [], vinculos: [], igrejaId: null, papel: null, ...DADOS_VAZIOS, fotos: {}, fila: [], online: true, pronto: true, definirSenha: false })
      return
    }
    const usuario = sessao.user.id
    if (get().sessao?.user.id !== usuario) {
      // outra pessoa entrou neste aparelho: nada do anterior fica na tela
      set({ perfil: null, igrejas: [], vinculos: [], igrejaId: null, papel: null, ...DADOS_VAZIOS, fotos: {}, fila: await lerFila(usuario) })
    }
    set({ sessao })
    let perfil: Perfil | null = null
    let vinculos: Estado["vinculos"] = []
    let lista: Igreja[] = []
    try {
      // O perfil é criado por um gatilho no banco; tenta algumas vezes logo após o cadastro
      for (let i = 0; i < 4 && !perfil; i++) {
        const { data, error } = await supabase.from("perfis").select("id, nome, email, desenvolvedor, precisa_senha, telefone, email_contato, foto, cadastro_completo").eq("id", usuario).maybeSingle()
        if (error) falhou(error)
        perfil = data as Perfil | null
        if (!perfil) await new Promise((r) => setTimeout(r, 500))
      }
      const [v, ig] = await Promise.all([
        supabase.from("membros").select("igreja_id, papel").eq("usuario_id", usuario),
        supabase.from("igrejas").select(SELECT_IGREJA).order("nome"),
      ])
      if (v.error) falhou(v.error)
      if (ig.error) falhou(ig.error)
      vinculos = (v.data ?? []) as Estado["vinculos"]
      lista = (ig.data ?? []) as Igreja[]
    } catch (e) {
      // sem internet: segue com o que está guardado (se houver)
      // (se o servidor respondeu, mesmo com erro, a internet está funcionando)
      set({ online: !ehErroDeRede(e), pronto: true })
      return
    }
    const igrejaId = escolhaInicial(lista)
    set({
      perfil,
      vinculos,
      igrejas: lista,
      online: true,
      definirSenha: get().definirSenha || !!perfil?.precisa_senha || perfil?.cadastro_completo === false || linkInicial.tipo === "recovery",
    })
    if (igrejaId !== get().igrejaId) await mostrarIgreja(igrejaId)
    set({ papel: papelNa(igrejaId), pronto: true })
    void assinarFotos([perfil?.foto])
    if (igrejaId) {
      await get().carregar().catch(() => {})
      assinarTempoReal()
    }
    void get().sincronizar()
  }

  /** Internet voltou (ou o app voltou para a frente): envia o que ficou e atualiza */
  async function voltouInternet() {
    if (!get().sessao || navigator.onLine === false) return
    await get().sincronizar()
    if (get().online && get().perfil) return
    const { data } = await supabase.auth.getSession()
    if (data.session) await aoMudarSessao(data.session)
  }

  async function enfileirar(op: OperacaoPendente) {
    const usuario = get().sessao?.user.id
    if (!usuario) throw new Error("Faça login novamente.")
    const fila = [...get().fila, op]
    set((s) => ({ fila, checkins: aplicarFila(s.checkins, fila, s.igrejaId) }))
    await gravarFila(usuario, fila)
  }

  /** Manda uma operação da fila; as três funções do banco aceitam o mesmo pedido de novo sem duplicar */
  function enviar(op: OperacaoPendente) {
    const sinal = limite(15000)
    if (op.tipo === "checkin")
      return supabase.rpc("fazer_checkin", { p_crianca: op.criancaId, p_observacao: op.observacao, p_sala: op.salaId, p_id: op.checkinId, p_codigo: op.codigo, p_quando: op.quando }).abortSignal(sinal)
    if (op.tipo === "saida")
      return supabase.rpc("fazer_saida", { p_checkin: op.checkinId, p_codigo: op.codigo, p_retirado_por: op.retiradoPor, p_quando: op.quando }).abortSignal(sinal)
    return supabase.rpc("fazer_saida_manual", { p_checkin: op.checkinId, p_retirado_por: op.retiradoPor, p_motivo: op.motivo, p_quando: op.quando }).abortSignal(sinal)
  }

  /** Tenta direto no servidor; sem internet, devolve null (quem chamou guarda na fila) */
  async function tentarAgora<T>(pedido: () => PromiseLike<{ data: unknown; error: unknown }>): Promise<T | null> {
    if (navigator.onLine === false) { set({ online: false }); return null }
    const { data, error } = await pedido()
    if (!error) { if (!get().online) set({ online: true }); return data as T }
    if (!ehErroDeRede(error)) falhou(error)
    set({ online: false })
    return null
  }

  return {
    sessao: null,
    perfil: null,
    pronto: false,
    carregando: false,
    definirSenha: false,
    boasVindas: false,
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
    locais: [],
    fotos: {},

    online: true,
    fila: [],

    iniciar: () => {
      let ativo = true
      void (async () => {
        await hidratar()
        const { data, error } = await supabase.auth.getSession()
        if (!ativo) return
        // sem internet e com a sessão vencida: o Supabase não consegue renovar agora, mas a sessão continua guardada
        if (!data.session && get().sessao && (error ? ehErroDeRede(error) : navigator.onLine === false)) {
          set({ online: false })
          return
        }
        await aoMudarSessao(data.session)
      })()
      const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
        if (evento === "PASSWORD_RECOVERY") set({ definirSenha: true })
        if (evento === "INITIAL_SESSION" || evento === "TOKEN_REFRESHED" || evento === "USER_UPDATED") return
        // Não chamar o Supabase dentro do callback (evita travamento); adia um tique
        setTimeout(() => void aoMudarSessao(sessao), 0)
      })
      const aoVoltar = () => quieto(voltouInternet())
      const aoCair = () => set({ online: false })
      const aoMostrar = () => document.visibilityState === "visible" && (get().fila.length || !get().online) && aoVoltar()
      window.addEventListener("online", aoVoltar)
      window.addEventListener("offline", aoCair)
      document.addEventListener("visibilitychange", aoMostrar)
      // de tempos em tempos, se ficou algo para enviar ou a internet caiu
      const relogio = window.setInterval(() => (get().fila.some((x) => !x.erro) || !get().online) && aoVoltar(), 30_000)
      return () => {
        ativo = false
        data.subscription.unsubscribe()
        window.removeEventListener("online", aoVoltar)
        window.removeEventListener("offline", aoCair)
        document.removeEventListener("visibilitychange", aoMostrar)
        clearInterval(relogio)
      }
    },

    escolherIgreja: async (id) => {
      salvarIgreja(id)
      await mostrarIgreja(id)
      if (id) {
        await get().carregar().catch(() => {})
        assinarTempoReal()
      } else {
        canal?.unsubscribe()
      }
    },

    sincronizar: async () => {
      const usuario = get().sessao?.user.id
      if (!usuario || enviando || navigator.onLine === false) return
      enviando = true
      try {
        for (let op = get().fila.find((x) => !x.erro); op; op = get().fila.find((x) => !x.erro)) {
          const atual = op
          try {
            const { data, error } = await enviar(atual)
            if (error) falhou(error)
            const k = paraCheckin(data as LinhaCheckin)
            set((s) => {
              const fila = s.fila.filter((x) => x.id !== atual.id)
              const checkins = atual.igrejaId === s.igrejaId ? aplicarFila([...s.checkins.filter((x) => x.id !== k.id), k], fila, s.igrejaId) : s.checkins
              return { fila, checkins, online: true }
            })
          } catch (e) {
            if (ehErroDeRede(e)) { set({ online: false }); break }
            // o servidor recusou (ex.: a criança já tinha entrado por outro celular): fica marcado para a pessoa ver
            set((s) => ({ online: true, fila: s.fila.map((x) => (x.id === atual.id ? { ...x, erro: mensagemErro(e) } : x)) }))
          }
          await gravarFila(usuario, get().fila)
        }
      } finally {
        enviando = false
      }
    },

    descartarPendente: async (id) => {
      const usuario = get().sessao?.user.id
      const op = get().fila.find((x) => x.id === id)
      if (!usuario || !op) return
      const fila = get().fila.filter((x) => x.id !== id)
      set((s) => ({
        fila,
        checkins: s.checkins.flatMap((k): Checkin[] => {
          if (k.id !== op.checkinId || !k.pendente) return [k]
          if (op.tipo === "checkin") return []
          return [{ ...k, saida: undefined, retiradoPor: undefined, saidaManual: false, motivoSaida: null, pendente: fila.some((x) => x.checkinId === k.id) }]
        }),
      }))
      await gravarFila(usuario, fila)
      if (get().online) quieto(carregarCheckins())
    },

    reenviarPendentes: async () => {
      const usuario = get().sessao?.user.id
      if (!usuario) return
      const fila = get().fila.map((x) => ({ ...x, erro: undefined }))
      set({ fila })
      await gravarFila(usuario, fila)
      await get().sincronizar()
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
            const criancas = (data as unknown as LinhaCrianca[]).map(paraCrianca)
            set({ criancas })
            void assinarFotos(caminhosDe(criancas))
          }),
          carregarCheckins(),
          carregarEventos(),
          carregarCelebracoes(),
          carregarOcorrencias(),
          carregarSalas(),
          carregarLocais(),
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
        if (!get().online) set({ online: true })
      } catch (e) {
        // sem internet: fica com o que já está na tela (guardado no aparelho)
        if (ehErroDeRede(e)) { set({ online: false }); return }
        throw e
      } finally {
        set({ carregando: false })
      }
    },

    sair: async () => {
      const usuario = get().sessao?.user.id
      salvarIgreja(null)
      const { error } = await supabase.auth.signOut()
      // sem internet o servidor não responde: sai pelo menos deste aparelho
      if (error) await supabase.auth.signOut({ scope: "local" })
      // o que ficou guardado da pessoa sai junto (a fila do que não foi enviado fica, para a próxima vez que ela entrar)
      if (usuario) await apagarCopiasDe(usuario)
      await esquecerTodasFotos()
    },

    salvarSenha: async (senha) => {
      const { error } = await supabase.auth.updateUser({ password: senha })
      if (error) falhou(error)
      const id = get().sessao?.user.id
      if (id) await supabase.from("perfis").update({ precisa_senha: false }).eq("id", id)
      set((s) => ({ definirSenha: false, boasVindas: !!linkInicial.tipo || !!s.perfil?.precisa_senha, perfil: s.perfil ? { ...s.perfil, precisa_senha: false } : s.perfil }))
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
      for (const r of c.responsaveis) {
        const { error: e2 } = await supabase.rpc("salvar_responsavel", {
          p_crianca: data.id, p_parentesco: r.parentesco, p_pessoa: r.pessoaId ?? null,
          p_nome: r.pessoaId ? null : r.nome, p_telefone: r.pessoaId ? null : r.telefone || null, p_email: r.pessoaId ? null : r.email || null,
        })
        if (e2) falhou(e2)
      }
      const { data: nova, error: e3 } = await supabase.from("criancas").select(SELECT_CRIANCA).eq("id", data.id).single()
      if (e3) falhou(e3)
      const crianca = paraCrianca(nova as unknown as LinhaCrianca)
      set((s) => ({ criancas: [...s.criancas, crianca].sort((a, b) => a.nome.localeCompare(b.nome)) }))
      return crianca
    },

    addResponsavel: async (criancaId, r) => {
      const { data, error } = await supabase.rpc("salvar_responsavel", {
        p_crianca: criancaId, p_parentesco: r.parentesco, p_pessoa: r.pessoaId ?? null,
        p_nome: r.pessoaId ? null : r.nome, p_telefone: r.pessoaId ? null : r.telefone || null, p_email: r.pessoaId ? null : r.email || null,
      })
      if (error) falhou(error)
      await recarregarCrianca(criancaId)
      return data as string
    },

    removerResponsavel: async (criancaId, responsavelId) => {
      const { data: foto, error } = await supabase.rpc("remover_responsavel", { p_id: responsavelId })
      if (error) falhou(error)
      // a pessoa saiu do cadastro: a foto dela também sai do armazenamento
      if (typeof foto === "string" && foto) {
        quieto(supabase.storage.from("fotos").remove([foto]))
        trocouFoto(foto)
      }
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
      const tabela = tipo === "c" ? "criancas" : "pessoas"
      const { error: e2 } = await supabase.from(tabela).update({ foto: caminho }).eq("id", id)
      if (e2) falhou(e2)
      trocouFoto(caminho)
      // a foto da pessoa aparece em todas as crianças que ela busca
      const ids = tipo === "c" ? [id] : get().criancas.filter((c) => c.responsaveis.some((r) => r.pessoaId === id)).map((c) => c.id)
      await Promise.all(ids.map(recarregarCrianca))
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
      const k0 = get().checkins.find((x) => x.id === checkinId)
      if (!k0?.pendente) {
        const data = await tentarAgora<LinhaCheckin>(() => supabase.rpc("fazer_saida_manual", { p_checkin: checkinId, p_retirado_por: retiradoPor, p_motivo: motivo }).abortSignal(limite(10000)))
        if (data) {
          const k = paraCheckin(data)
          set((s) => ({ checkins: s.checkins.map((x) => (x.id === k.id ? k : x)) }))
          return
        }
      }
      if (!k0) throw new Error("Check-in não encontrado.")
      await enfileirar({ id: novoId(), igrejaId: igreja(), tipo: "saidaManual", checkinId, retiradoPor, motivo, quando: new Date().toISOString() })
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
      // o id e o código nascem aqui: se a internet cair no meio, o mesmo check-in é enviado depois sem duplicar
      const checkinId = novoId()
      const codigo = gerarCodigo(new Set(get().checkins.filter((k) => !k.saida).map((k) => k.codigo)))
      const data = await tentarAgora<LinhaCheckin>(() =>
        supabase.rpc("fazer_checkin", { p_crianca: criancaId, p_observacao: observacao, p_sala: salaId ?? null, p_id: checkinId, p_codigo: codigo }).abortSignal(limite(10000)),
      )
      if (data) {
        const k = paraCheckin(data)
        set((s) => ({ checkins: [...s.checkins.filter((x) => x.id !== k.id), k] }))
        return k
      }
      // sem internet: registra aqui e envia quando voltar
      const { criancas, salas, perfil } = get()
      const crianca = criancas.find((c) => c.id === criancaId)
      if (!crianca) throw new Error("Criança não encontrada.")
      const sala = salaId ? salas.find((s) => s.id === salaId) ?? null : salaDaCrianca(crianca, salas)
      if (!sala) throw Object.assign(new Error("Nenhuma sala cobre a idade. Escolha a sala."), { code: "P0004" })
      const op = {
        id: novoId(), igrejaId: igreja(), tipo: "checkin" as const, checkinId, criancaId, salaId: sala.id, sala: sala.nome,
        observacao, codigo, registradoNome: perfil?.nome ?? null, quando: new Date().toISOString(),
      }
      await enfileirar(op)
      return checkinLocal(op)
    },

    fazerSaida: async (checkinId, codigo, retiradoPor) => {
      const k0 = get().checkins.find((x) => x.id === checkinId)
      // check-in que ainda não chegou no servidor: a saída vai para a fila logo atrás dele
      if (!k0?.pendente) {
        const data = await tentarAgora<LinhaCheckin>(() => supabase.rpc("fazer_saida", { p_checkin: checkinId, p_codigo: codigo, p_retirado_por: retiradoPor }).abortSignal(limite(10000)))
        if (data) {
          const k = paraCheckin(data)
          set((s) => ({ checkins: s.checkins.map((x) => (x.id === k.id ? k : x)) }))
          return
        }
      }
      // sem internet: confere o código aqui mesmo
      if (!k0) throw new Error("Check-in não encontrado.")
      if (k0.codigo !== codigo.trim().toUpperCase()) throw new Error("Código não confere.")
      await enfileirar({ id: novoId(), igrejaId: igreja(), tipo: "saida", checkinId, codigo: k0.codigo, retiradoPor, quando: new Date().toISOString() })
    },

    salvarEvento: async (dados, alvo) => {
      const linha = deEvento(dados)
      const ins = async (extra: Record<string, unknown> = {}) => {
        const { error } = await supabase.from("eventos").insert({ ...linha, ...extra, igreja_id: igreja() })
        if (error) falhou(error)
      }
      const upd = async (id: string, campos: Record<string, unknown>) => {
        const { error } = await supabase.from("eventos").update(campos).eq("id", id)
        if (error) falhou(error)
      }
      if (!alvo) await ins()
      else {
        const { ocorrencia: o, modo } = alvo
        const serie = o.serieId ? get().eventos.find((e) => e.id === o.serieId) : undefined
        if (!serie || !o.dataNaSerie) await upd(o.evento.id, linha)
        else if (modo === "este") {
          // um dia só: vira um evento à parte ligado à série
          const soDia = { ...linha, repetir: "nao", dias_semana: null, repetir_ate: null, repetir_vezes: null }
          if (o.evento.id !== serie.id) await upd(o.evento.id, soDia)
          else await ins({ ...soDia, serie_id: serie.id, data_original: o.dataNaSerie })
        } else if (modo === "todos" || o.dataNaSerie <= serie.data) {
          // a série inteira: mudar o dia desloca o começo da série
          const desloc = Math.round((dataDe(dados.data).getTime() - dataDe(o.data).getTime()) / 86400000)
          await upd(serie.id, { ...linha, data: isoData(addDias(dataDe(serie.data), desloc)), ...(desloc !== 0 ? { excecoes: [] } : {}) })
        } else {
          // este e os seguintes: a série atual termina na véspera e nasce uma nova a partir daqui
          const corte = o.dataNaSerie
          const vespera = addDias(dataDe(corte), -1)
          const antes = datasDaSerie(serie, vespera).length
          await upd(serie.id, { repetir_ate: isoData(vespera), repetir_vezes: null })
          const restantes = linha.repetir_vezes ? Math.max(1, linha.repetir_vezes - antes) : null
          const { data: nova, error } = await supabase.from("eventos")
            .insert({ ...linha, repetir_vezes: restantes, excecoes: serie.excecoes.filter((x) => x >= corte), igreja_id: igreja() })
            .select("id").single()
          if (error) falhou(error)
          const r = await supabase.from("eventos").update({ serie_id: (nova as { id: string }).id }).eq("serie_id", serie.id).gte("data_original", corte)
          if (r.error) falhou(r.error)
        }
      }
      await carregarEventos()
    },

    excluirEvento: async (o, modo) => {
      const serie = o.serieId ? get().eventos.find((e) => e.id === o.serieId) : undefined
      const del = async (id: string) => {
        const { error } = await supabase.from("eventos").delete().eq("id", id)
        if (error) falhou(error)
      }
      if (!serie || !o.dataNaSerie) await del(o.evento.id)
      else if (modo === "todos" || (modo === "seguintes" && o.dataNaSerie <= serie.data)) await del(serie.id)
      else if (modo === "este") {
        const { error } = await supabase.from("eventos").update({ excecoes: [...new Set([...serie.excecoes, o.dataNaSerie])] }).eq("id", serie.id)
        if (error) falhou(error)
        if (o.evento.id !== serie.id) await del(o.evento.id)
      } else {
        const { error } = await supabase.from("eventos").update({ repetir_ate: isoData(addDias(dataDe(o.dataNaSerie), -1)), repetir_vezes: null }).eq("id", serie.id)
        if (error) falhou(error)
        const r = await supabase.from("eventos").delete().eq("serie_id", serie.id).gte("data_original", o.dataNaSerie)
        if (r.error) falhou(r.error)
      }
      await carregarEventos()
    },

    inscrever: async (o) => {
      const { error } = await supabase.rpc("inscrever_evento", { p_evento: o.evento.id, p_data: o.evento.repetir !== "nao" ? o.data : null })
      if (error) falhou(error)
      await carregarEventos()
    },

    salvarLocal: async ({ id, ...c }) => {
      const linha: Record<string, unknown> = {}
      if (c.nome !== undefined) linha.nome = c.nome.trim()
      if (c.descricao !== undefined) linha.descricao = c.descricao.trim() || null
      if (c.capacidade !== undefined) linha.capacidade = c.capacidade
      if (c.cor !== undefined) linha.cor = c.cor
      if (c.ativo !== undefined) linha.ativo = c.ativo
      if (id) {
        const { error } = await supabase.from("locais").update(linha).eq("id", id)
        if (error) falhou(error)
      } else {
        const ordem = Math.max(-1, ...get().locais.map((l) => l.ordem)) + 1
        const { error } = await supabase.from("locais").insert({ ...linha, ordem, igreja_id: igreja() })
        if (error) falhou(error)
      }
      await carregarLocais()
    },

    removerLocal: async (id) => {
      const { error } = await supabase.from("locais").delete().eq("id", id)
      if (error) falhou(error)
      set((s) => ({ locais: s.locais.filter((l) => l.id !== id) }))
      await carregarEventos()
    },

    reordenarLocais: async (ids) => {
      set((s) => ({ locais: ids.map((id, i) => ({ ...s.locais.find((x) => x.id === id)!, ordem: i })) }))
      const r = await Promise.all(ids.map((id, i) => supabase.from("locais").update({ ordem: i }).eq("id", id)))
      const erro = r.find((x) => x.error)?.error
      if (erro) { await carregarLocais(); falhou(erro) }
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

    salvarMeuPerfil: async ({ nome, telefone, email, foto }) => {
      const id = get().sessao?.user.id
      if (!id) throw new Error("Faça login novamente.")
      const caminho = `u/${id}.jpg`
      if (foto) {
        const { error } = await supabase.storage.from("fotos").upload(caminho, foto, { upsert: true, contentType: "image/jpeg" })
        if (error) falhou(error)
        trocouFoto(caminho)
      }
      const { data, error } = await supabase.rpc("salvar_meu_perfil", { p_nome: nome, p_telefone: telefone, p_email: email, p_com_foto: !!foto })
      if (error) falhou(error)
      const p = data as Perfil
      set((s) => ({ perfil: s.perfil ? { ...s.perfil, ...p } : p }))
      await assinarFotos([p.foto])
    },

    convidar: async ({ email, telefone, nome, papel, novaSenha }) => {
      const { data, error } = await supabase.functions.invoke("convidar", {
        body: { igreja_id: igreja(), email: email || undefined, telefone: telefone || undefined, nome, papel, nova_senha: novaSenha },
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
      // o servidor também apaga a conta do convite que nunca foi usado (não fica lixo)
      const { error } = await supabase.rpc("remover_acesso", { p_membro: membroId })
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

/**
 * Guarda no aparelho o que está na tela (um pouco depois de cada mudança, sem pesar):
 * na próxima vez o app abre na hora com esses dados, mesmo sem internet.
 */
let relogioCopia = 0
useApp.subscribe((s, antes) => {
  if (!s.pronto || !s.sessao || !s.perfil) return
  const mudou = s.perfil !== antes.perfil || s.vinculos !== antes.vinculos || s.igrejas !== antes.igrejas || s.igrejaId !== antes.igrejaId || CAMPOS_IGREJA.some((c) => s[c] !== antes[c])
  if (!mudou) return
  clearTimeout(relogioCopia)
  relogioCopia = window.setTimeout(() => {
    const a = useApp.getState()
    if (!a.sessao || !a.perfil) return
    const usuario = a.sessao.user.id
    void gravarLocal(chaveBase(usuario), { perfil: a.perfil, vinculos: a.vinculos, igrejas: a.igrejas } satisfies CopiaBase)
    if (a.igrejaId) {
      const copia = Object.fromEntries(CAMPOS_IGREJA.map((c) => [c, a[c]])) as CopiaIgreja
      void gravarLocal(chaveIgreja(usuario, a.igrejaId), copia)
    }
  }, 800)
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
  /** depois de cadastrar a criança com "mandar acesso": a ficha abre já com o convite pronto */
  conviteAoAbrir: { criancaId: string; responsavel: Pick<Responsavel, "nome" | "telefone" | "email"> } | null
  setConviteAoAbrir: (v: Janelas["conviteAoAbrir"]) => void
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
  conviteAoAbrir: null,
  setConviteAoAbrir: (v) => set({ conviteAoAbrir: v }),
}))
