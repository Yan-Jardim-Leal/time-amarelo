# Sinal Amarelo

App mobile de apoio à segurança contra incêndio: leitura de QR code dos equipamentos,
avisos e pendências, dados da empresa e registro de ocorrências.

Por enquanto é só o frontend (React + Vite), com dados de exemplo em `src/data/mock.js`.

## Rodar

```bash
npm install
npm run dev
```

Qualquer e-mail e senha entram. O tutorial aparece só no primeiro login; para ver de novo,
use **Empresa > Ver o tutorial de novo**.

## Estrutura

- `src/App.jsx`: fluxo intro > login > tutorial > app
- `src/lib/navigation.jsx`: pilha de telas com transições nativas (push estilo iOS, modal em cartão, voltar arrastando da borda)
- `src/screens/`: uma tela por arquivo
- `src/components/`: marca, barra superior, folha inferior e toast
