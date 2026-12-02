// Depois do build no Vercel: empacota as telas (dist/) num .zip para o app Android se atualizar sozinho.
// Gera dist/atualizacao/<versão>.zip e dist/atualizacao/versao.json (o app confere este arquivo).
// Fora do Vercel (no computador ou no GitHub, montando o APK) não faz nada: o APK leva as telas dentro dele.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { zipSync } from "fflate"

if (!process.env.VERCEL) process.exit(0)

const SITE = "https://aprisco-roan.vercel.app"
const versao = (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 12)
if (!versao) {
  console.log("pacote-atualizacao: sem o commit, nada a empacotar")
  process.exit(0)
}

const raiz = "dist"
const arquivos = {}
const juntar = (pasta) => {
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome)
    if (statSync(caminho).isDirectory()) juntar(caminho)
    else arquivos[relative(raiz, caminho).split(sep).join("/")] = readFileSync(caminho)
  }
}
juntar(raiz)

const zip = zipSync(arquivos, { level: 9 })
mkdirSync(join(raiz, "atualizacao"), { recursive: true })
writeFileSync(join(raiz, "atualizacao", `${versao}.zip`), zip)
writeFileSync(join(raiz, "atualizacao", "versao.json"), JSON.stringify({ versao, url: `${SITE}/atualizacao/${versao}.zip` }))
console.log(`pacote-atualizacao: ${versao} (${(zip.length / 1024).toFixed(0)} KB)`)
