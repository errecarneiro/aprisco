import type { Sala } from "./format"

export type Responsavel = {
  nome: string
  parentesco: string
  telefone: string
  email?: string | null
}

export type Papel = "admin" | "equipe" | "responsavel"

export type Perfil = {
  id: string
  nome: string
  email: string | null
  papel: Papel
}

export type Crianca = {
  id: string
  nome: string
  /** yyyy-mm-dd */
  nascimento: string
  alergias: string
  observacoes: string
  responsaveis: Responsavel[]
  cor: string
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
