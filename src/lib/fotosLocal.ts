/**
 * Fotos guardadas no próprio aparelho (Cache Storage): abrem na hora, mesmo sem internet,
 * e não são baixadas de novo a cada vez que o app abre.
 * Uma foto guardada há mais de 3 dias é conferida de novo no servidor (pode ter sido trocada em outro aparelho).
 */
const NOME = "aprisco-fotos-v1"
const VALIDADE = 3 * 86400_000
const chave = (caminho: string) => `https://fotos.aprisco.local/${caminho}`
const temCache = () => typeof caches !== "undefined"

export async function fotoGuardada(caminho: string): Promise<{ url: string; velha: boolean } | null> {
  if (!temCache()) return null
  try {
    const r = await (await caches.open(NOME)).match(chave(caminho))
    if (!r) return null
    const em = Number(r.headers.get("x-salvo-em") ?? 0)
    return { url: URL.createObjectURL(await r.blob()), velha: Date.now() - em > VALIDADE }
  } catch {
    return null
  }
}

/** Baixa a foto pelo endereço temporário e guarda para a próxima vez */
export async function guardarFoto(caminho: string, endereco: string) {
  if (!temCache()) return
  try {
    const r = await fetch(endereco)
    if (!r.ok) return
    const blob = await r.blob()
    await (await caches.open(NOME)).put(chave(caminho), new Response(blob, { headers: { "content-type": blob.type || "image/jpeg", "x-salvo-em": String(Date.now()) } }))
  } catch {
    /* sem espaço ou sem internet: fica para a próxima */
  }
}

/** Guarda várias, poucas de cada vez (não pesa no celular nem na internet) */
export async function guardarAosPoucos(lista: [caminho: string, endereco: string][]) {
  const fila = [...lista]
  const trabalhar = async () => {
    for (let item = fila.shift(); item; item = fila.shift()) await guardarFoto(...item)
  }
  await Promise.all([trabalhar(), trabalhar()])
}

export async function esquecerFoto(caminho: string) {
  if (!temCache()) return
  try {
    await (await caches.open(NOME)).delete(chave(caminho))
  } catch {
    /* nada a fazer */
  }
}

export async function esquecerTodasFotos() {
  if (!temCache()) return
  try {
    await caches.delete(NOME)
  } catch {
    /* nada a fazer */
  }
}
