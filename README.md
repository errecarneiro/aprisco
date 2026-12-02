# Aprisco

App de gestão da igreja: cadastro de crianças, check-in e saída seguros com QR code e código de retirada, agenda de eventos, financeiro e área dos pais.

> Fase atual: **protótipo com dados de exemplo**. Os dados ficam salvos no navegador do aparelho (localStorage). Ainda não há login nem banco de dados compartilhado.

## Rodar no computador

```powershell
npm install
npm run dev
```

Abra http://localhost:5173. Para testar no celular na mesma rede Wi-Fi, use o endereço "Network" que aparece no terminal.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Motion (animações), lucide-react (ícones), qrcode.react
- Zustand (estado, com persistência local)
- vite-plugin-pwa (instalável no celular)

## Estrutura

- `src/pages/` — telas: Início, Crianças, Check-in, Agenda, Financeiro, Área dos pais
- `src/components/janelas/` — janelas de check-in, saída com código, cadastro e ficha da criança
- `src/components/comum.tsx` — peças reaproveitadas (etiqueta de segurança, avatar, números animados)
- `src/lib/` — tipos, formatação, dados de exemplo e estado do app
- `prototipo/` — primeira versão em HTML único, só para referência

## Próximos passos

1. Supabase: banco de dados, login da equipe e login dos pais
2. Leitura do QR pela câmera na saída
3. Impressão de etiquetas
4. Avisos para os pais pelo WhatsApp
