# Requisitos

O documento completo de requisitos tem **55 requisitos funcionais (RF)**, **20 não funcionais (RNF)** e **24 regras de negócio (RN)**. Cada item traz a origem: **[B]** brainstorm do time, **[P]** documento da MODELLAME, **[S]** sugestão.

Esta página resume os grupos principais.

## Funcionais (resumo)
- **Cadastro**: instalações, andares, equipamentos com código e QR, planta baixa por andar e quantitativo.
- **Registros**: formulários RS1 a RS10 com os campos oficiais; RS3 e RS5 abertos pelo QR.
- **Pendências**: abertura por anomalia, fecho com resolução e foto do relatório.
- **Assinatura**: digital no app ou impressão A4 e upload da cópia rubricada.
- **Alertas**: 60, 30, 15, 7 e 0 dias e após o vencimento, por pop-up, e-mail e push.
- **Relatórios**: dossiê RS1 a RS10, relatório anual, um livro isolado, por período; exportação PDF, XLSX e ZIP.
- **Mapa**: planta clicável com o histórico de cada equipamento.
- **Arquivos antigos**: upload de fotos e documentos para uma área "Por organizar".

## Não funcionais (resumo)
- PWA instalável, responsiva, com funcionamento offline.
- HTTPS obrigatório; autenticação com perfis e papéis.
- Histórico imutável de movimentações (auditoria).
- Exportações legíveis por pessoas (relatório formal) e por máquina (XLSX).

## Regras de negócio (exemplos)
- Fechar uma pendência exige resolução escrita e foto do relatório.
- A numeração de cada livro RS é sequencial e feita pelo servidor.
- A IA nunca grava direto: o resultado fica "em revisão" até uma pessoa confirmar.
- A matriz de periodicidade das manutenções é configurável e validada pela MODELLAME.
