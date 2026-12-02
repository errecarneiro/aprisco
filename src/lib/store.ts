import { create } from "zustand"
import { persist } from "zustand/middleware"
import { gerarCodigo, idade, salaPorIdade, uid } from "./format"
import { CORES, gerarDadosExemplo } from "./seed"
import type { Checkin, Crianca, Evento, Lancamento } from "./types"

type Dados = {
  criancas: Crianca[]
  checkins: Checkin[]
  eventos: Evento[]
  lancamentos: Lancamento[]
}

type Acoes = {
  addCrianca: (c: Omit<Crianca, "id" | "cor">) => Crianca
  fazerCheckin: (criancaId: string) => Checkin
  fazerSaida: (checkinId: string, retiradoPor: string) => void
  addEvento: (e: Omit<Evento, "id" | "inscritos">) => void
  inscrever: (eventoId: string) => void
  addLancamento: (l: Omit<Lancamento, "id">) => void
  restaurarExemplo: () => void
}

export const useApp = create<Dados & Acoes>()(
  persist(
    (set, get) => ({
      ...gerarDadosExemplo(),

      addCrianca: (c) => {
        const nova: Crianca = { ...c, id: uid(), cor: CORES[get().criancas.length % CORES.length] }
        set((s) => ({ criancas: [...s.criancas, nova] }))
        return nova
      },

      fazerCheckin: (criancaId) => {
        const s = get()
        const ja = s.checkins.find((k) => k.criancaId === criancaId && !k.saida)
        if (ja) return ja
        const c = s.criancas.find((x) => x.id === criancaId)!
        const emUso = new Set(s.checkins.filter((k) => !k.saida).map((k) => k.codigo))
        const novo: Checkin = {
          id: uid(),
          criancaId,
          codigo: gerarCodigo(emUso),
          sala: salaPorIdade(idade(c.nascimento)),
          entrada: new Date().toISOString(),
        }
        set({ checkins: [...s.checkins, novo] })
        return novo
      },

      fazerSaida: (checkinId, retiradoPor) =>
        set((s) => ({
          checkins: s.checkins.map((k) =>
            k.id === checkinId ? { ...k, saida: new Date().toISOString(), retiradoPor } : k,
          ),
        })),

      addEvento: (e) => set((s) => ({ eventos: [...s.eventos, { ...e, id: uid(), inscritos: 0 }] })),

      inscrever: (eventoId) =>
        set((s) => ({
          eventos: s.eventos.map((e) =>
            e.id === eventoId && e.inscritos < e.vagas ? { ...e, inscritos: e.inscritos + 1 } : e,
          ),
        })),

      addLancamento: (l) => set((s) => ({ lancamentos: [...s.lancamentos, { ...l, id: uid() }] })),

      restaurarExemplo: () => set(gerarDadosExemplo()),
    }),
    { name: "aprisco-dados-v1" },
  ),
)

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
