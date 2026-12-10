# Contexto do desafio

## O hackathon
O desafio foi proposto pela **MODELLAME** no hackathon da UPB. A síntese do enunciado, das notas e da reunião de 9 de dezembro de 2026 é a base de tudo o que está nesta wiki.

## O que foi pedido
- **Digitalizar os 10 Registros de Segurança** (RS1 a RS10, art. 201.º do RT-SCIE) que fazem parte das Medidas de Autoproteção (MAPS) de um edifício.
- O entregável principal é a **arquitetura**: funcional, tecnológica, de dados e de fluxos.
- O **protótipo é opcional**, mas dá vantagem.

## Prioridades
- **RS3**: anomalias nos equipamentos de segurança.
- **RS5**: manutenção dos equipamentos de segurança.
- **RS7**: incêndios.
- O RS9 (formação) também foi citado.

## Equipamentos em foco
Extintores, carretéis / RIA, SADI (detecção de incêndio) e portas corta-fogo (acrescentadas na reunião).

## Alertas pedidos
Avisos de manutenção a **60, 30, 15, 7 e 0 dias** e após o vencimento. A matriz de operações (o que é verificado e com que periodicidade) deve ser configurável no banco e validada pela MODELLAME.

## Caso de estudo
**Centro Oftalmológico de Bragança** (MAPS, cap. VI, pp. 91 a 93), usado para testes. Os dados do protótipo são fictícios ("Loja Rua Direita").

## Ideias iniciais do time (brainstorm de 9/dez)
- QR em cada equipamento: o app só pergunta "manutenção ou anomalia" e gera o registro.
- Facilidade para quem usa pouco (por exemplo, moradores).
- Página inicial só com o que é relevante.
- Alertas recorrentes desde 2 meses antes (push, e-mail).
- PWA instalável e upload de arquivos e fotos.
