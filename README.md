# Vigora

App mobile (PWA) que digitaliza os Registos de Segurança (RS1 a RS10) das Medidas de Autoproteção.
Foco: registar em menos de 30 segundos (QR + 2 ou 3 toques) e nenhuma pendência fecha sem evidência.

Por enquanto é só o frontend (React + Vite), com dados de exemplo em `src/data/mock.js`.

## Rodar

```bash
npm install
npm run dev
```

Para começar do zero (intro, login, tutorial e montagem do edifício), apagando tudo o que o app guardou no navegador:

```bash
npm run dev:limpo
```

Com o servidor já rodando, basta abrir o app com `?reset` no endereço, por exemplo `http://localhost:5173/?reset`.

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
- `src/screens/Registro.jsx`: quiz que classifica o registro entre RS 1 e RS 10 e coleta o relato inicial
- `src/screens/Registros.jsx` e `RegistroDetalhe.jsx`: pendentes, finalizados e as etapas de cada registro
- `src/data/registros.js`: relato e etapas de cada RS, e as perguntas do quiz
- `src/lib/registros-store.js`: registros salvos no navegador, com exemplos iniciais
- `src/screens/Perfil.jsx` e `src/lib/perfil.js`: perfil em uso e as assinaturas pendentes de cada pessoa
- `src/lib/pdf.js`: documento do registro em PDF, com espaço para assinar à mão
- `src/lib/elementos-store.js` e `src/screens/Equipamentos.jsx` / `EquipamentoForm.jsx`: cadastro editável de equipamentos e instalações
- `src/lib/plantas.js` e `src/screens/Planta.jsx`: plantas baixas por andar (PDF ou imagem) com os equipamentos clicáveis
- `src/components/Movimentacoes.jsx`: histórico de movimentações dos documentos (aba Histórico em Registros e no detalhe de cada registro)
- `src/lib/fotos.js`: fotos anexadas aos registros, guardadas no IndexedDB
- `src/lib/quantitativo.js` e `src/screens/ImportarQuantitativo.jsx`: leitura do quantitativo de equipamentos em PDF; `src/lib/planta-envio.js` posiciona os equipamentos pelos códigos escritos na prancha
- `src/screens/Exportar.jsx`, `src/lib/exportar.js` e `exportar-colunas.js`: exportação dos registros por período: relatório formal em PDF (identificação, título oficial de cada grupo do Art. 201.º, rubricas em miniatura e validação), planilha XLSX ou ZIP com o documento completo de cada registro, com compartilhamento
- `src/lib/qr.js`: leitura de QR pela câmera (leitor nativo do navegador ou jsQR) e por foto, e etiquetas de QR para imprimir; `src/components/FichaEquipamento.jsx` mostra o histórico do equipamento lido
- `src/screens/ConfigurarEdificio.jsx` e `src/data/apresentacao.js`: apresentação do primeiro acesso. A pessoa envia o projeto de SCI em PDF e o app encena a análise, carregando as plantas e os equipamentos extraídos do projeto P1045-SCI por `scripts/extrair-apresentacao.py` (imagens em `public/apresentacao`)
- `src/lib/alertas.js`, `src/screens/Manutencoes.jsx` e `src/components/AlertasPopup.jsx`: manutenções periódicas e avisos (pop-up no app; os e-mails ficam registrados até existir um servidor de envio)
- `src/components/`: marca, barra superior, folha inferior e toast
