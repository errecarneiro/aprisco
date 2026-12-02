// Gera as imagens de origem do ícone e da tela de abertura do app Android.
// Uso: node scripts/gerar-icones-android.mjs && npx capacitor-assets generate --android
import { mkdirSync } from "node:fs"
import sharp from "sharp"

mkdirSync("assets", { recursive: true })

const fundo = (lado) => `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b54e8"/><stop offset="1" stop-color="#2f2b84"/></linearGradient>
    <radialGradient id="s" cx=".82" cy=".14" r=".62"><stop offset="0" stop-color="#fbbf24" stop-opacity=".32"/><stop offset="1" stop-color="#f3b13b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="64" height="64" fill="url(#g)"/><rect width="64" height="64" fill="url(#s)"/>
</svg>`

// casa centralizada; "escala" define quanto do quadro ela ocupa
const casa = (lado, escala) => {
  const t = (1 - escala) * 32
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 64 64">
  <g transform="translate(${t} ${t + escala * 1}) scale(${escala})">
    <path d="M15 46V28l17-12 17 12v18" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M26 46v-9h12v9" fill="none" stroke="#f3b13b" stroke-width="4.5" stroke-linejoin="round"/>
  </g>
</svg>`
}

const png = (svg) => sharp(Buffer.from(svg)).png()

await png(fundo(1024)).toFile("assets/icon-background.png")
await png(casa(1024, 0.62)).toFile("assets/icon-foreground.png")
await sharp(Buffer.from(fundo(1024))).composite([{ input: Buffer.from(casa(1024, 0.9)) }]).png().toFile("assets/icon-only.png")
// abertura: igual à do site (index.html) — fundo creme do tema claro, luzes âmbar e índigo,
// e o quadradinho índigo com a casa, um pouco acima do centro (lá embaixo dele vem o nome "Aprisco").
// Assim a abertura nativa e a do site são a mesma imagem e a troca entre elas não aparece.
const abertura = (escuro) => {
  const L = 2732
  const lado = 262 // ~84px da tela do site num celular comum
  const x = (L - lado) / 2
  const y = (L - lado) / 2 - 75
  const casaY = y + lado * 0.2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}" viewBox="0 0 ${L} ${L}">
  <defs>
    <radialGradient id="sol" cx="1" cy="0" r=".7"><stop offset="0" stop-color="#f4b440" stop-opacity="${escuro ? ".14" : ".22"}"/><stop offset="1" stop-color="#f4b440" stop-opacity="0"/></radialGradient>
    <radialGradient id="anil" cx="0" cy="1" r=".7"><stop offset="0" stop-color="#6a5ce0" stop-opacity="${escuro ? ".22" : ".16"}"/><stop offset="1" stop-color="#6a5ce0" stop-opacity="0"/></radialGradient>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a5ce0"/><stop offset="1" stop-color="#3b3f9c"/></linearGradient>
    <radialGradient id="brilho" cx=".85" cy=".1" r=".55"><stop offset="0" stop-color="#ffc85a" stop-opacity=".55"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>
    <filter id="sombra" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="30" stdDeviation="40" flood-color="#3b3f9c" flood-opacity=".35"/></filter>
  </defs>
  <rect width="${L}" height="${L}" fill="${escuro ? "#15162b" : "#fbf9f4"}"/>
  <rect width="${L}" height="${L}" fill="url(#sol)"/><rect width="${L}" height="${L}" fill="url(#anil)"/>
  <g filter="url(#sombra)"><rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="${lado * 0.31}" fill="url(#g)"/></g>
  <rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="${lado * 0.31}" fill="url(#brilho)"/>
  <g transform="translate(${x + lado * 0.2} ${casaY}) scale(${(lado * 0.6) / 32})">
    <path d="M7 24V14.5L16 8l9 6.5V24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12.5 24v-5h7v5" fill="none" stroke="#ffc95c" stroke-width="2.6" stroke-linejoin="round"/>
  </g>
</svg>`
}
await png(abertura(false)).toFile("assets/splash.png")
await png(abertura(true)).toFile("assets/splash-dark.png")
console.log("imagens geradas em assets/")
