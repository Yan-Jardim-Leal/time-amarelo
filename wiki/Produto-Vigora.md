# Produto Vigora

**Vigora** = Segurança + Registro + Evidência + Automação.

## Proposta de valor
Manter os livros RS1 a RS10 sempre em dia, com o menor esforço possível para quem está no terreno, e ter as evidências prontas para qualquer inspeção.

## Perfis
- **Técnico de segurança**: registra manutenções e anomalias, fecha pendências.
- **Brigadista**: reporta anomalias, consulta a planta e o histórico.
- **Coordenador da brigada**: importa plantas e quantitativos, revisa a leitura da IA, assina e exporta relatórios.
- **Sistema (agendador)**: gera os alertas de prazo.

## Funcionalidades
1. **QR por equipamento** (ex.: `SA:EX-014`): abre o RS5 (manutenção) ou o RS3 (anomalia) já preenchido.
2. **Offline-first**: o registro fica numa fila no celular e sincroniza quando a rede volta.
3. **Pendências**: fechar exige "como foi resolvido" e a foto do relatório.
4. **Etapas, assinantes e histórico** em cada registro. A assinatura pode ser no app ou um documento assinado à mão e anexado.
5. **Planta baixa por andar** (PDF ou imagem) com os equipamentos posicionados e clicáveis.
6. **Alertas** de manutenção a 60, 30, 15 e 7 dias, por pop-up, e-mail e push.
7. **Exportação por período**: relatório formal em PDF, planilha XLSX ou ZIP.
8. **Importação com IA**: lê o quantitativo de equipamentos e a planta e propõe o cadastro, que só é gravado depois da confirmação humana. Ver [Inteligência Artificial](Inteligencia-Artificial).
9. **Índice de risco** no início, calculado a partir de pendências e prazos.

## Princípios de design
Uma ação principal por tela, uma cor de destaque, formulários com uma pergunta por tela e barra inferior com 4 ícones.
