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
- `src/lib/alertas.js`, `src/screens/Manutencoes.jsx` e `src/components/AlertasPopup.jsx`: manutenções periódicas e avisos (pop-up no app; os e-mails ficam registrados até existir um servidor de envio)
- `src/components/`: marca, barra superior, folha inferior e toast
