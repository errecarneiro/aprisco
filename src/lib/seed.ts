import { addDias, hoje, idade, isoData, salaPorIdade, uid } from "./format"
import type { Checkin, Crianca, Evento, Lancamento } from "./types"

export const CORES = ["#4b4fb8", "#1f8a5b", "#c2771b", "#8a4fd0", "#c4473f", "#127c8f", "#b0366e", "#5b7f1b"]

/** Dados de exemplo gerados em relação à data de hoje, para o app sempre parecer "vivo". */
export function gerarDadosExemplo() {
  const h = hoje()
  const ano = h.getFullYear()
  const mesHoje = String(h.getMonth() + 1).padStart(2, "0")
  const diaHoje = String(h.getDate()).padStart(2, "0")

  const base: Omit<Crianca, "id" | "cor">[] = [
    { nome: "Laura Mendes Ribeiro", nascimento: `${ano - 6}-03-14`, alergias: "Amendoim", observacoes: "Usa bombinha de asma; fica na mochila.", responsaveis: [{ nome: "Carla Mendes", parentesco: "Mãe", telefone: "(11) 98821-4410" }, { nome: "Paulo Ribeiro", parentesco: "Pai", telefone: "(11) 97730-1122" }] },
    { nome: "Davi Oliveira Santos", nascimento: `${ano - 8}-07-02`, alergias: "", observacoes: "", responsaveis: [{ nome: "Juliana Oliveira", parentesco: "Mãe", telefone: "(11) 99104-3387" }] },
    { nome: "Sofia Almeida Costa", nascimento: `${ano - 2}-01-20`, alergias: "Lactose", observacoes: "Trazer fralda extra.", responsaveis: [{ nome: "Fernanda Almeida", parentesco: "Mãe", telefone: "(11) 98450-7765" }, { nome: "Rita Costa", parentesco: "Avó", telefone: "(11) 3344-2210" }] },
    { nome: "Miguel Ferreira Lima", nascimento: `${ano - 10}-11-09`, alergias: "", observacoes: "", responsaveis: [{ nome: "André Ferreira", parentesco: "Pai", telefone: "(11) 99671-0098" }] },
    { nome: "Helena Souza Prado", nascimento: `${ano - 5}-05-28`, alergias: "Corante vermelho", observacoes: "", responsaveis: [{ nome: "Patrícia Souza", parentesco: "Mãe", telefone: "(11) 98112-5540" }] },
    { nome: "Arthur Carvalho Nunes", nascimento: `${ano - 7}-09-17`, alergias: "", observacoes: "Fica tímido nos primeiros minutos; acolher com calma.", responsaveis: [{ nome: "Carla Mendes", parentesco: "Madrinha", telefone: "(11) 98821-4410" }, { nome: "Bruno Carvalho", parentesco: "Pai", telefone: "(11) 97455-0021" }] },
    { nome: "Valentina Rocha Dias", nascimento: `${ano - 11}-02-11`, alergias: "", observacoes: "", responsaveis: [{ nome: "Marcos Rocha", parentesco: "Pai", telefone: "(11) 99233-8871" }] },
    { nome: "Gabriel Martins Teixeira", nascimento: `${ano - 3}-08-05`, alergias: "Ovo", observacoes: "", responsaveis: [{ nome: "Aline Martins", parentesco: "Mãe", telefone: "(11) 98007-6643" }] },
    { nome: "Alice Barbosa Freitas", nascimento: `${ano - 9}-04-23`, alergias: "", observacoes: "", responsaveis: [{ nome: "Juliana Oliveira", parentesco: "Tia", telefone: "(11) 99104-3387" }, { nome: "Tiago Barbosa", parentesco: "Pai", telefone: "(11) 97661-4402" }] },
    { nome: "Pedro Henrique Lopes", nascimento: `${ano - 4}-${mesHoje}-${diaHoje}`, alergias: "", observacoes: "Aniversariante de hoje!", responsaveis: [{ nome: "Simone Lopes", parentesco: "Mãe", telefone: "(11) 98330-1907" }] },
    { nome: "Lucas Gomes Pereira", nascimento: `${ano - 1}-06-30`, alergias: "", observacoes: "Ainda mama; mãe deixa mamadeira identificada.", responsaveis: [{ nome: "Renata Gomes", parentesco: "Mãe", telefone: "(11) 99502-3318" }] },
    { nome: "Isabela Cardoso Melo", nascimento: `${ano - 12}-10-03`, alergias: "Dipirona", observacoes: "", responsaveis: [{ nome: "Eduardo Cardoso", parentesco: "Pai", telefone: "(11) 98774-1209" }] },
  ]
  const criancas: Crianca[] = base.map((c, i) => ({ ...c, id: `c${i + 1}`, cor: CORES[i % CORES.length] }))

  const agora = Date.now()
  const ck = (i: number, codigo: string, minAtras: number): Checkin => ({
    id: uid(),
    criancaId: criancas[i].id,
    codigo,
    sala: salaPorIdade(idade(criancas[i].nascimento)),
    entrada: new Date(agora - minAtras * 60000).toISOString(),
  })
  const checkins: Checkin[] = [ck(0, "K7RA", 34), ck(2, "M4TE", 31), ck(3, "HX9P", 27), ck(5, "D3WC", 22), ck(7, "LU6F", 18), ck(9, "P9AN", 12)]

  const ev = (dias: number, titulo: string, hora: string, local: string, tipo: Evento["tipo"], vagas = 0, inscritos = 0): Evento => ({
    id: uid(), titulo, data: isoData(addDias(h, dias)), hora, local, tipo, vagas, inscritos,
  })
  const eventos: Evento[] = [
    ev(3, "Ensaio do coral infantil", "15:00", "Templo", "Ensaio", 40, 31),
    ev(5, "Culto de Santa Ceia", "10:00", "Templo", "Culto"),
    ev(9, "Reunião de professores do Kids", "20:00", "Sala 3", "Reunião", 15, 9),
    ev(12, "Festa das Crianças", "16:00", "Salão social", "Kids", 80, 64),
    ev(19, "Culto de celebração", "19:00", "Templo", "Culto"),
    ev(33, "Retiro de famílias", "08:00", "Sítio Recanto Verde", "Retiro", 120, 87),
    ev(46, "Acampamento Kids", "08:00", "Sítio Recanto Verde", "Kids", 50, 50),
  ]

  const lancamentos: Lancamento[] = []
  const L = (d: Date, descricao: string, categoria: string, tipo: Lancamento["tipo"], valor: number) =>
    lancamentos.push({ id: uid(), data: isoData(d), descricao, categoria, tipo, valor })
  // mês anterior inteiro + mês atual até hoje
  for (const offset of [-1, 0]) {
    const ini = new Date(h.getFullYear(), h.getMonth() + offset, 1)
    const fim = offset === 0 ? h : new Date(h.getFullYear(), h.getMonth(), 0)
    let semana = 0
    for (let d = new Date(ini); d <= fim; d = addDias(d, 1)) {
      const dia = d.getDate()
      if (d.getDay() === 0) {
        semana++
        L(d, "Dízimos do culto de domingo", "Dízimos", "entrada", 6400 + ((semana * 397 + dia * 53) % 900))
        L(d, "Ofertas do culto de domingo", "Ofertas", "entrada", 960 + ((semana * 211 + dia * 31) % 420) + 0.5 * (semana % 2))
      }
      if (dia === 5) L(d, "Conta de energia", "Contas fixas", "saida", 812.4)
      if (dia === 6) L(d, "Aluguel do salão social", "Aluguel", "saida", 2400)
      if (dia === 10) L(d, "Material do ministério infantil", "Ministério Kids", "saida", 486.9)
      if (dia === 15) L(d, "Oferta missionária", "Missões", "entrada", 2350)
      if (dia === 18) L(d, "Sustento do missionário em Moçambique", "Missões", "saida", 2000)
      if (dia === 20) L(d, "Conta de água", "Contas fixas", "saida", 214.3)
      if (dia === 25) L(d, "Lanche das crianças do mês", "Ministério Kids", "saida", 360)
      if (dia === 28) L(d, "Manutenção do som", "Manutenção", "saida", 950)
    }
  }

  return { criancas, checkins, eventos, lancamentos }
}
