import type { Sala } from "./format"

export type Responsavel = {
  id?: string
  nome: string
  parentesco: string
  telefone: string
  email?: string | null
  /** preenchido quando o responsável já tem conta ativa e vinculada */
  usuarioId?: string | null
  /** caminho da foto no armazenamento */
  foto?: string | null
}

/** Cargo dentro de uma igreja */
export type PapelIgreja = "admin" | "equipe" | "responsavel"
/** Cargo efetivo na sessão (o desenvolvedor vê tudo, de todas as igrejas) */
export type Papel = "desenvolvedor" | PapelIgreja

export const ROTULO_PAPEL: Record<Papel, string> = {
  desenvolvedor: "Desenvolvedor",
  admin: "Administrador",
  equipe: "Equipe",
  responsavel: "Responsável",
}

export type Perfil = {
  id: string
  nome: string
  email: string | null
  desenvolvedor: boolean
  precisa_senha: boolean
}

export type Igreja = {
  id: string
  nome: string
  cidade: string
}

export type Membro = {
  id: string
  igreja_id: string
  usuario_id: string | null
  email: string
  nome: string
  papel: PapelIgreja
  criado_em: string
}

export type ResultadoConvite = { status: "ativo" | "pendente" | "convidado"; link?: string }

export type Crianca = {
  id: string
  nome: string
  /** yyyy-mm-dd */
  nascimento: string
  alergias: string
  observacoes: string
  genero: "" | "Feminino" | "Masculino"
  diagnostico: string
  foto: string | null
  responsaveis: Responsavel[]
  cor: string
}

export type Celebracao = {
  id: string
  titulo: string
  sala: Sala
  /** ISO datetime */
  inicio: string
  fim: string
  fechadaEm: string | null
}

export type TipoOcorrencia = "intercorrencia" | "decisao"
export const ROTULO_OCORRENCIA: Record<TipoOcorrencia, string> = { intercorrencia: "Intercorrência", decisao: "Decisão" }

export type Ocorrencia = {
  id: string
  criancaId: string
  checkinId: string | null
  tipo: TipoOcorrencia
  descricao: string
  autor: string | null
  criadoPor: string | null
  criadoEm: string
}

export type Checkin = {
  id: string
  criancaId: string
  codigo: string
  sala: Sala
  /** ISO datetime */
  entrada: string
  saida?: string
  retiradoPor?: string
  celebracaoId: string | null
  observacao: string
  saidaManual: boolean
  motivoSaida: string | null
  registradoNome: string | null
  entregueNome: string | null
}

export const TIPOS_EVENTO = ["Culto", "Kids", "Ensaio", "Reunião", "Retiro"] as const
export type TipoEvento = (typeof TIPOS_EVENTO)[number]

export type Evento = {
  id: string
  titulo: string
  /** yyyy-mm-dd */
  data: string
  hora: string
  local: string
  tipo: TipoEvento
  /** 0 = sem inscrição */
  vagas: number
  inscritos: number
}

export type TipoLancamento = "entrada" | "saida"

export const CATEGORIAS: Record<TipoLancamento, string[]> = {
  entrada: ["Dízimos", "Ofertas", "Missões", "Eventos", "Outras entradas"],
  saida: ["Contas fixas", "Aluguel", "Ministério Kids", "Manutenção", "Missões", "Eventos", "Outras saídas"],
}

export type Lancamento = {
  id: string
  /** yyyy-mm-dd */
  data: string
  descricao: string
  categoria: string
  tipo: TipoLancamento
  valor: number
}
