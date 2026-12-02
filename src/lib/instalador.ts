import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core"

/** Parte nativa do app Android (android/.../InstaladorPlugin.java) */
type Instalador = {
  baixar(o: { url: string }): Promise<{ ok: boolean }>
  instalar(): Promise<{ precisaPermissao: boolean }>
  addListener(evento: "progresso", fn: (p: { baixado: number; total: number }) => void): Promise<PluginListenerHandle>
}

export const Instalador = registerPlugin<Instalador>("Instalador")

/** Este app já sabe se atualizar por dentro? (os APKs antigos ainda não tinham essa parte) */
export const atualizaPorDentro = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Instalador")
