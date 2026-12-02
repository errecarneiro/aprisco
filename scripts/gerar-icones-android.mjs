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
// abertura: fundo em degradê e a casa pequena no centro
for (const nome of ["splash.png", "splash-dark.png"]) {
  await sharp(Buffer.from(fundo(2732))).composite([{ input: Buffer.from(casa(2732, 0.22)) }]).png().toFile(`assets/${nome}`)
}
console.log("imagens geradas em assets/")
