# Aprisco

App de gestão da igreja: cadastro de crianças, check-in e saída seguros com QR code e código de retirada, agenda de eventos, financeiro e área dos pais.

> Dados no **Supabase** (projeto `aprisco`, região São Paulo) com login e regras de segurança por linha. Hospedagem no **Vercel**: cada envio para `main` publica automaticamente.

## Acessos (várias igrejas)

Cada informação pertence a uma igreja. O cargo vale por igreja (tabela `membros`):

- **Desenvolvedor** (`perfis.desenvolvedor`): vê e gerencia todas as igrejas; cria igrejas.
- **Administrador**: cargo máximo da igreja; acessos, financeiro e tudo mais.
- **Equipe**: crianças, check-in, saída, agenda e convite de responsáveis.
- **Responsável**: só os próprios filhos, o código de retirada e a agenda.

Não existe cadastro aberto. O acesso é dado em **Acessos** (ou na ficha da criança, para responsáveis): a função `supabase/functions/convidar` gera um link de convite, enviado pelo WhatsApp, e a pessoa cria a própria senha. Todo vínculo exige e-mail confirmado. Quem participa de mais de uma igreja escolhe a igreja após o login e troca pelo menu do perfil.

A saída é validada no banco (`fazer_saida`): sem o código certo, a entrega não é registrada. Quando o responsável está sem o código, a equipe pode registrar uma **saída sem código** (`fazer_saida_manual`), que exige motivo e fica marcada no histórico com o nome de quem entregou.

## Configurações da igreja (administrador)

Em **Configurações**, cada igreja define:

- **Salas**: nome, faixa de idade (em anos ou meses), capacidade, cor, local, descrição, ordem e se está ativa. No check-in a criança vai para a primeira sala ativa que cobre a idade; a equipe pode escolher outra na hora, e a ficha pode ter uma sala fixa. A tela avisa quando sobra idade sem sala.
- **Check-in**: exigir celebração aberta, bloquear sala lotada e se a equipe pode fazer saída sem código.
- **Agenda e caixa**: tipos de evento e categorias de entrada e saída.
- **Igreja**: nome, cidade, telefone e endereço.

Igrejas novas já nascem com Berçário, Maternal, Juniores e Pré-adolescentes, que podem ser trocadas.

## Domingo a domingo

- **Celebrações**: o culto é aberto por sala (uma ou todas de uma vez) e fechado no fim. O check-in entra sozinho na celebração aberta da sala da criança.
- **Fotos** da criança e dos responsáveis (bucket privado `fotos`, reduzidas no celular antes de enviar). Na saída, as fotos aparecem lado a lado para conferir quem está buscando.
- **Ficha**: gênero, alergias, diagnóstico (selo nas listas), cuidados, histórico de presenças e registros.
- **Registros**: intercorrências e decisões. Os responsáveis veem os registros dos próprios filhos.
- **QR**: o responsável tem o QR da família (check-in rápido); a etiqueta tem o QR do código de retirada. A equipe lê os dois pela câmera.

Variáveis em `.env.local` (não vai para o Git): `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.

## App Android assinado (GitHub Releases)

O app Android é feito com **Capacitor** (pasta `android/`) e é distribuído pelo **GitHub Releases**. O site não é mais instalável pelo navegador (o PWA foi removido; um service worker temporário se desinstala de quem tinha a versão antiga).

- **Telas**: o app abre o site publicado, então toda mudança publicada no Vercel chega na hora.
- **App nativo**: a ação "App Android" (`.github/workflows/app-android.yml`) monta o APK assinado e cria um lançamento `vX.Y.Z` com o arquivo `aprisco.apk`. Roda sozinha quando muda `android/`, `capacitor.config.ts` ou `assets/`, e pode ser rodada à mão (com as notas da versão).
- **Download**: o QR e o botão Baixar app apontam para `releases/latest/download/aprisco.apk`, que sempre é a versão mais nova (`src/lib/versaoApp.ts`).
- **Atualização**: ao abrir (e ao voltar para) o app, ele consulta o último lançamento e, se for mais novo, oferece **Atualizar**; o APK novo instala por cima porque tem a mesma assinatura.
- O repositório dos lançamentos precisa ser **público**. Para usar outro repositório só de lançamentos: troque `REPO_RELEASES` em `src/lib/versaoApp.ts`, crie a variável `APRISCO_RELEASES_REPO` e o segredo `APRISCO_RELEASES_TOKEN` (token com permissão de escrita nesse repositório).
- Chave de assinatura: `Documents/aprisco-assinatura` (fora do Git; **guarde uma cópia**). Segredos: `APRISCO_KEYSTORE_B64` e `APRISCO_KEYSTORE_SENHA`.
- O AAB (Play Store) fica nos artefatos de cada execução.
- Ícones: `node scripts/gerar-icones-android.mjs && npx capacitor-assets generate --android`.

No iPhone, o Aprisco é usado pelo Safari; um app de iPhone exige a App Store (conta Apple de US$ 99/ano e um Mac).

## Rodar no computador

```powershell
npm install
npm run dev
```

Abra http://localhost:5173. Para testar no celular na mesma rede Wi-Fi, use o endereço "Network" que aparece no terminal.

## Stack

- React 19 + Vite + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Motion (animações), lucide-react (ícones), qrcode.react, jsQR (leitura de QR pela câmera)
- Zustand (estado, com persistência local)
- Capacitor (app Android assinado, distribuído pelo GitHub Releases)

## Estrutura

- `src/pages/` — telas: Início, Crianças, Check-in, Agenda, Financeiro, Área dos pais
- `src/components/janelas/` — janelas de check-in, saída com código, cadastro e ficha da criança
- `src/components/comum.tsx` — peças reaproveitadas (etiqueta de segurança, avatar, números animados)
- `src/lib/` — tipos, formatação, dados de exemplo e estado do app
- `prototipo/` — primeira versão em HTML único, só para referência

## Próximos passos

1. Remover os dados de exemplo antes do uso real
2. Pais fazendo sozinhos: cadastro dos filhos, check-in pelo celular, avisos, vagas em tempo real
3. Voluntários, escalas e tarefas
4. Eventos completos (PIX, lotes, faixa de idade) e relatórios
5. Impressão de etiquetas
