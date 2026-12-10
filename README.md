# Sinal Amarelo

App mobile (PWA) que digitaliza os Registos de Segurança (RS1 a RS10) das Medidas de Autoproteção.
Foco: registar em menos de 30 segundos (QR + 2 ou 3 toques) e nenhuma pendência fecha sem evidência.

Por enquanto é só o frontend (React + Vite), com dados de exemplo em `src/data/mock.js`.

## Rodar

```bash
npm install
npm run dev
```

Qualquer e-mail e senha entram. O tutorial aparece só no primeiro login; para ver de novo,
use **Empresa > Ver o tutorial de novo**.

## O fluxo de registo

1. **Escanear** o QR do equipamento (ou **Registar sem QR**: foto + 2 perguntas).
2. **Manutenção ou anomalia?** O app gera o RS5 ou RS3 já preenchido (RN02/RN03).
3. Anomalia: tocar numa das anomalias comuns do tipo de equipamento. Manutenção: confirmar.
4. **Sem rede** o registo fica no telemóvel e segue sozinho depois (Empresa > Simular sem rede).
5. **Fechar pendência** exige "como foi resolvido" + foto do relatório.
6. **Sem conta** (Login > Reportar um problema): só Escanear e Reportar; o reporte fica "a confirmar".

## Estrutura

- `src/App.jsx`: fluxo intro > login > tutorial > app
- `src/lib/navigation.jsx`: pilha de telas com transições nativas (push estilo iOS, modal em cartão, voltar arrastando da borda)
- `src/lib/dados.jsx`: registos, pendências, numeração RS e fila offline (localStorage)
- `src/screens/Registo.jsx`: o fluxo de registo, um passo por ecrã
- `src/screens/`: uma tela por arquivo
- `src/components/`: marca, barra superior, folha inferior e toast
