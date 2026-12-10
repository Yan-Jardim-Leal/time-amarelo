# Inteligência Artificial

## Princípios
- A IA roda **sempre em job assíncrono**, nunca na tela do usuário.
- **Revisão humana antes de gravar**: o resultado fica "em revisão" até uma pessoa conferir e confirmar.
- **Caminho barato primeiro**: só chama o modelo quando a extração simples de texto não basta.
- O job guarda o **hash do arquivo** para não ler o mesmo PDF duas vezes.

## Onde a IA é chamada
| # | Caso | Entrada | Saída |
|---|------|---------|-------|
| 1 | Quantitativo de equipamentos | PDF | Tipo, quantidade, andar e código de cada linha |
| 2 | Planta baixa do edifício | PDF ou imagem + lista de códigos cadastrados | Código e posição (x, y de 0 a 1) de cada símbolo |
| 3 | Sugestão de anomalia (opcional, RS3) | Foto | Anomalia sugerida, que o técnico aceita ou edita |

## Fluxo
1. O cliente faz upload direto ao S3, que emite um evento.
2. A API confere o hash, enfileira o job e responde `202`.
3. O worker baixa o arquivo e tenta extrair o texto (pdf.js / pdfplumber), aplicando regex e o catálogo de tipos. **Sem IA.**
4. **Só se o PDF for escaneado ou a leitura vier incompleta:** rasteriza a página (~2400 px), faz OCR (Tesseract / Textract) e chama o **Claude com visão**, com saída em schema JSON.
5. Na planta, envia a imagem e a lista de códigos cadastrados e valida se o código existe e se não está em outro andar.
6. Grava o resultado como "em revisão" no PostgreSQL e avisa o cliente por SSE.
7. A pessoa confere, corrige e confirma. Só então os equipamentos são cadastrados.

## Lista fechada de tipos
`EX` extintor · `HD` hidrante / carretel · `LE` luz de emergência · `DF` detector · `AM` acionador manual · `AS` alarme sonoro · `SP` sprinkler · `PCF` porta corta-fogo · `SN` sinalização

O schema de saída aceita só esses prefixos; qualquer outro valor é rejeitado na validação. Os nomes por extenso são a leitura do time e ainda precisam ser confirmados com a MODELLAME.

## Plano futuro
Ler as MAPS completas para cadastrar equipamentos e organizar arquivos antigos enviados para "Por organizar", sempre com confirmação do responsável.

Diagramas: [sequência da importação](Diagramas#2-sequência-importação-com-ia-e-revisão-humana) e [casos de uso](Diagramas#5-casos-de-uso-uml).
