# Protótipo

Existem duas versões com o mesmo visual e comportamento. Os dados são fictícios ("Loja Rua Direita") e ficam só no navegador.

## O que o protótipo já faz
Telas de entrada e login, início com índice de risco, mapa clicável, leitura de QR, livros RS1 a RS10, relatórios gerados e assináveis, versão de impressão A4, exportação e importação em Excel e PDF, notificações do sistema, alertas em pop-up, modo claro e escuro, e instalação como app (PWA).

**Ainda simulado:** câmera do QR, envio de push com o app fechado (precisa de servidor VAPID), backend e IA.

## Versão React (principal)
Código na branch [`dev/matheus`](https://github.com/Yan-Jardim-Leal/time-amarelo/tree/dev/matheus).

Stack: Vite, React 19, SheetJS (xlsx), jsPDF + AutoTable, qrcode-generator.

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint       # Oxlint
npm run build      # gera dist/
npm run preview    # serve dist/ em http://localhost:4173
```

Estrutura:
```
public/        manifest.webmanifest, sw.js, ícones
src/
  main.jsx     arranque: tema, service worker, alertas
  App.jsx      roteador por hash e barra inferior
  store.js     estado da interface
  data.js      dados fictícios, campos RS1–RS10, risco
  screens/     Auth, Home, Map, Flow (QR), Reports, Conta
```

## Versão HTML (v8)
Um único `index.html` com `manifest`, `sw.js` e as bibliotecas em `vendor/`. Serve para demonstração rápida.

## Publicar
A instalação e as notificações exigem **HTTPS**. Publique a pasta `dist/` (React) ou a pasta do HTML no Netlify, Vercel, Cloudflare Pages ou GitHub Pages. A navegação usa `#`, então não é preciso configurar redirecionamentos.

## Instalar no celular
- **Android (Chrome):** "Instalar app" ou menu → "Adicionar à tela inicial".
- **iPhone (Safari, iOS 16.4+):** Compartilhar → "Adicionar à Tela de Início". As notificações só funcionam abrindo pelo ícone.
