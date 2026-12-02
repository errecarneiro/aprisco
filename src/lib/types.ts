/** Quem busca a criança: o laço criança <-> pessoa da família (a mesma pessoa pode buscar vários irmãos) */
export type Responsavel = {
  /** id do laço com esta criança */
  id?: string
  /** a pessoa (mãe, avô...): a mesma em todas as crianças que ela busca */
  pessoaId?: string
  nome: string
  parentesco: string
  /** só dígitos (DDD + número); vazio para quem não tem celular */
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
  telefone: string | null
  /** e-mail de contato (para quem entra pelo WhatsApp) */
  email_contato: string | null
  /** caminho da foto (u/<id>.jpg) */
  foto: string | null
  /** já passou pelo primeiro acesso (dados + foto) */
  cadastro_completo: boolean
}

export type Igreja = {
  id: string
  nome: string
  cidade: string
  telefone: string
  endereco: string
  tipos_evento: string[]
  categorias_entrada: string[]
  categorias_saida: string[]
  /** check-in só com a celebração da sala aberta */
  exigir_celebracao: boolean
  /** não deixa passar da capacidade da sala */
  bloquear_sala_lotada: boolean
  /** equipe pode fazer saída sem código (se não, só o administrador) */
  permitir_saida_manual: boolean
}

export type Sala = {
  id: string
  nome: string
  idadeMinMeses: number
  /** inclusive: "até 2 anos" = 35 meses */
  idadeMaxMeses: number
  capacidade: number | null
  cor: string
  local: string
  descricao: string
  ativa: boolean
  ordem: number
}

export type Membro = {
  id: string
  igreja_id: string
  usuario_id: string | null
  email: string
  nome: string
  papel: PapelIgreja
  criado_em: string
  telefone: string | null
  /** foto do perfil da pessoa (quando ela já entrou e cadastrou) */
  foto?: string | null
  /** já criou a senha e completou o cadastro */
  cadastro_completo?: boolean
  /** a conta ainda não tem senha (abriu o convite e parou) */
  precisa_senha?: boolean
  /** última vez que entrou no app */
  ultimo_acesso?: string | null
  /** crianças que a pessoa busca nesta igreja */
  criancas?: string[]
}

export type ResultadoConvite = { status: "ativo" | "pendente" | "convidado" | "nova_senha"; link?: string; login: "email" | "whatsapp" }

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
  /** sala fixa escolhida pela equipe; vazio = pela idade */
  salaId: string | null
  responsaveis: Responsavel[]
  cor: string
}

export type Celebracao = {
  id: string
  titulo: string
  /** nome da sala no momento (fica no histórico) */
  sala: string
  salaId: string | null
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
  sala: string
  salaId: string | null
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
  /** feito sem internet, ainda não chegou no servidor */
  pendente?: boolean
}

export const TIPOS_EVENTO_PADRAO = ["Culto", "Kids", "Ensaio", "Reunião", "Retiro"]
export type TipoEvento = string

export type Repeticao = "nao" | "diario" | "semanal" | "mensal" | "anual"

/** Onde os eventos acontecem (cadastrado em Configurações) */
export type Local = {
  id: string
  nome: string
  descricao: string
  capacidade: number | null
  cor: string
  ativo: boolean
  ordem: number
}

export type Evento = {
  id: string
  titulo: string
  /** yyyy-mm-dd: o dia do evento, ou o primeiro dia de uma série */
  data: string
  /** hh:mm */
  hora: string
  horaFim: string | null
  diaTodo: boolean
  /** nome do local (copiado do cadastro, ou escrito à mão) */
  local: string
  localId: string | null
  tipo: TipoEvento
  descricao: string
  /** 0 = sem inscrição */
  vagas: number
  inscritos: number
  repetir: Repeticao
  /** a cada N dias/semanas/meses/anos */
  intervalo: number
  /** 0 = domingo; só para "semanal" */
  diasSemana: number[] | null
  /** mensal: no mesmo dia do mês, ou na mesma semana (ex.: 2º domingo) */
  mensalPor: "dia" | "semana"
  repetirAte: string | null
  repetirVezes: number | null
  /** dias apagados de uma série */
  excecoes: string[]
  /** quando é um dia alterado de uma série: a série e o dia original */
  serieId: string | null
  dataOriginal: string | null
}

export type TipoLancamento = "entrada" | "saida"

export const CATEGORIAS_PADRAO: Record<TipoLancamento, string[]> = {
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
