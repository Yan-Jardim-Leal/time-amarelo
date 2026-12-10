# Registos SCIE (MODELLAME) — web app em React (PWA)

Protótipo da app de registos de segurança contra incêndio (RS1 a RS10, art. 201.º do RT-SCIE), feito em
**React + Vite**. É uma página web responsiva (telemóvel e computador) que se instala no ecrã principal como uma app.
Os dados são fictícios (Loja Rua Direita / Ana Costa) e ficam só na memória do navegador.

Esta versão é a conversão para React do protótipo em HTML único (versão 8), com o mesmo comportamento e o mesmo visual:
ecrãs de entrada, início com risco, mapa clicável, leitura de QR, livros RS1 a RS10, relatórios gerados e assináveis,
versão de impressão A4, exportação e importação em Excel e PDF, notificações, alertas em pop-up, modo claro e escuro e animações.

## Requisitos
- Node.js 20.19 ou mais recente (testado com Node 22) e npm.

## Desenvolvimento
```bash
npm install
npm run dev        # abre em http://localhost:5173
npm run lint       # verificação com Oxlint
```

## Build
```bash
npm run build      # gera a pasta dist/
npm run preview    # serve a dist/ em http://localhost:4173 para testar o build
```
O build:
- usa caminhos relativos (`base: './'`), por isso funciona na raiz de um domínio ou numa subpasta (por exemplo GitHub Pages);
- preenche automaticamente o `sw.js` com a lista de todos os ficheiros gerados e com uma versão nova da cache,
  para a app funcionar sem rede e os telemóveis já instalados receberem a atualização. Já não é preciso mudar
  o número da versão à mão.

## Pôr online (obrigatório HTTPS)
A instalação e as notificações só funcionam numa página servida por HTTPS (ou em `localhost`).
Publique **o conteúdo da pasta `dist/`** depois de `npm run build`:

- **Netlify:** build command `npm run build`, publish directory `dist`. Ou arraste a pasta `dist/` para https://app.netlify.com/drop.
- **Vercel:** framework "Vite", build `npm run build`, output `dist`.
- **Cloudflare Pages:** build `npm run build`, output `dist`.
- **GitHub Pages:** publique a pasta `dist/` (por exemplo com uma GitHub Action que corre `npm ci && npm run build`
  e usa `actions/upload-pages-artifact` com `path: dist`).

A navegação usa `#` no endereço (ex.: `#inicio`, `#mapa`), por isso não é preciso configurar redirecionamentos no servidor.

## Estrutura
```
index.html               página base (metadados da PWA, letras)
public/                  copiado tal como está para a dist/
  manifest.webmanifest   nome, ícones e cores da app instalada
  sw.js                  service worker (sem rede, notificações, Web Push)
  icons/                 ícones da app
src/
  main.jsx               arranque: tema, service worker, alertas
  App.jsx                router por hash, tab bar e animações de entrada
  Overlays.jsx           toast, folha de exportar/importar e pop-up de alertas
  store.js               estado da interface e lojas do toast, folha e pop-up
  data.js                dados fictícios, campos oficiais RS1–RS10, risco e coimas
  ui.jsx                 peças comuns (ícones, linhas, planta, QR Code, campos)
  theme.js               modo claro, escuro ou automático
  styles.css             identidade visual (igual ao protótipo)
  screens/               ecrãs: Auth, Home, Map, Flow (QR), Reports, Conta
  lib/notify.js          notificações, alertas diários e instalação
  lib/exportImport.jsx   Excel (SheetJS) e PDF (jsPDF + AutoTable)
```
As bibliotecas de Excel e PDF são carregadas só quando se exporta ou importa (import dinâmico) e ficam guardadas pelo service worker.

## Instalar no telemóvel
- **Android (Chrome):** abra o endereço, toque em "Instalar app" (ou menu ⋮ → "Adicionar ao ecrã principal").
- **iPhone (Safari, iOS 16.4 ou mais recente):** abra o endereço, toque em Partilhar → "Adicionar ao ecrã principal".
  No iPhone, as notificações só funcionam depois de instalar e abrir a app a partir do ícone.

## Notificações
- Na app: Conta → Notificações no telemóvel → "Ativar notificações" → aceite o pedido do sistema.
  Use "Enviar notificação de teste" para confirmar.
- São notificações reais do sistema. Ao abrir a app (uma vez por dia) são enviados os avisos de prazos a 60, 30, 15, 7 e 0 dias,
  vencidos e anomalias em aberto.
- **Avisos com a app totalmente fechada** precisam de um servidor de envio (Web Push com chaves VAPID). Fica para a fase seguinte;
  o `sw.js` já tem o código para receber essas mensagens.

## Alertas dentro da app (pop-up)
- Ao entrar, os alertas de prazos e anomalias aparecem em pop-up no topo do ecrã.
- Tocar no pop-up abre o equipamento ou a pendência; deslizar para cima ou tocar no X fecha.
- Liga e desliga em Conta → Dentro da app → Alertas em pop-up.

## Exportar e importar relatórios
- Botão de setas em Relatórios (todos os livros), em cada livro RS e em cada relatório gerado.
- **Excel:** um separador por livro (RS1 a RS10) com as colunas oficiais, mais um separador Resumo.
- **PDF:** A4, Arial 12, uma tabela por registo e linhas de assinatura.
- **Importar:** ficheiros Excel exportados pela app ou o "modelo Excel vazio" preenchido; PDFs exportados pela app
  (levam os dados embutidos). Outros PDFs ficam em "Por organizar" até a IA estar pronta.
- Registos com um número que já existe não são duplicados.
- Nota técnica: a SheetJS instalada é a 0.18.5 (a última no registo npm), a mesma do protótipo. Antes de produção, troque pela
  versão atual de https://cdn.sheetjs.com (`npm i https://cdn.sheetjs.com/xlsx-<versão>/xlsx-<versão>.tgz`), que corrige falhas
  conhecidas na leitura de ficheiros.
