/**
 * Onde o app Android é distribuído: GitHub Releases.
 * O repositório precisa ser público para qualquer pessoa conseguir baixar.
 * Se os lançamentos forem para outro repositório, troque aqui e na variável
 * APRISCO_RELEASES_REPO do GitHub Actions.
 */
export const REPO_RELEASES = "errecarneiro/aprisco"

/** Link fixo que sempre baixa o APK do lançamento mais recente (usado no QR e no botão) */
export const LINK_APK = `https://github.com/${REPO_RELEASES}/releases/latest/download/aprisco.apk`
export const PAGINA_RELEASES = `https://github.com/${REPO_RELEASES}/releases/latest`

export type Lancamento = { versao: string; codigo: number; tamanho: number; data: string; notas: string }

type RespostaGithub = {
  tag_name: string
  name: string
  body: string | null
  published_at: string
  assets: { name: string; size: number }[]
}

let cache: Promise<Lancamento | null> | null = null

/** Último lançamento publicado (a API do GitHub aceita chamadas do navegador) */
export function buscarUltimoLancamento(forcar = false): Promise<Lancamento | null> {
  if (cache && !forcar) return cache
  cache = fetch(`https://api.github.com/repos/${REPO_RELEASES}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } })
    .then((r) => (r.ok ? (r.json() as Promise<RespostaGithub>) : null))
    .then((r) => {
      if (!r) return null
      const apk = r.assets.find((a) => a.name === "aprisco.apk")
      if (!apk) return null
      // o workflow grava o número da versão (versionCode) num comentário das notas
      const codigo = Number(/codigo:(\d+)/.exec(r.body ?? "")?.[1] ?? 0)
      const notas = (r.body ?? "").replace(/<!--[\s\S]*?-->/g, "").trim()
      return { versao: r.tag_name.replace(/^v/, ""), codigo, tamanho: apk.size, data: r.published_at, notas }
    })
    .catch(() => null)
  return cache
}

export const megabytes = (bytes: number) => (bytes / 1024 / 1024).toFixed(1).replace(".", ",")
