import { Capacitor } from "@capacitor/core"
import { SITE } from "@/lib/versaoApp"

/** Versão destas telas (o commit publicado); vem do build */
export const VERSAO_WEB: string = import.meta.env.VITE_VERSAO_WEB ?? "dev"

const INTERVALO = 30 * 60_000
let ultimaVerificacao = 0

/**
 * App Android: as telas vão dentro do APK (abre na hora, sem internet).
 * Quando sai uma versão nova no site, o app baixa sozinho em segundo plano
 * e troca na próxima vez que for aberto. Se a versão nova não abrir direito,
 * o próprio app volta para a anterior.
 */
export async function iniciarAtualizacao() {
  if (!Capacitor.isNativePlatform()) return
  const { CapacitorUpdater } = await import("@capgo/capacitor-updater")
  // "abriu bem": sem isso, o app desfaz a atualização sozinho
  await CapacitorUpdater.notifyAppReady().catch(() => {})

  const verificar = async () => {
    if (navigator.onLine === false || Date.now() - ultimaVerificacao < INTERVALO) return
    ultimaVerificacao = Date.now()
    try {
      const r = await fetch(`${SITE}/atualizacao/versao.json`, { cache: "no-store" })
      if (!r.ok) return
      const { versao, url } = (await r.json()) as { versao?: string; url?: string }
      if (!versao || !url || versao === VERSAO_WEB) return
      const { bundles } = await CapacitorUpdater.list()
      const pronto = bundles.find((b) => b.version === versao && b.status !== "error")
      const pacote = pronto ?? (await CapacitorUpdater.download({ url, version: versao }))
      await CapacitorUpdater.next({ id: pacote.id })
    } catch {
      ultimaVerificacao = 0 // falhou (internet caiu no meio): tenta de novo depois
    }
  }

  window.setTimeout(() => void verificar(), 4000)
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && void verificar())
  window.addEventListener("online", () => void verificar())
}
