# Aprisco

App de gestão da igreja: cadastro de crianças, check-in e saída seguros com QR code e código de retirada, agenda de eventos, financeiro e área dos pais.

> Dados no **Supabase** (projeto `aprisco`, região São Paulo) com login e regras de segurança por linha. Hospedagem no **Vercel**: cada envio para `main` publica automaticamente.

## Acessos

- **Administração**: tudo, inclusive financeiro e a tela Equipe. A primeira conta criada vira administradora.
- **Equipe**: crianças, check-in, saída e agenda.
- **Responsável**: vê só os próprios filhos e o código de retirada. O vínculo é feito pelo e-mail cadastrado na ficha da criança, depois que o e-mail da conta é confirmado.

A saída é validada no banco (`fazer_saida`): sem o código certo, a entrega não é registrada.

Variáveis em `.env.local` (não vai para o Git): `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.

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

1. Remover os dados de exemplo antes do uso real
2. Leitura do QR pela câmera na saída
3. Impressão de etiquetas
4. Avisos para os pais pelo WhatsApp
