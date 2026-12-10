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
- `src/screens/ConfigurarEdificio.jsx` e `src/data/apresentacao.js`: primeiro acesso, com três caminhos: dados à mão, MAP em PDF ou pranchas (PDF). Nas pranchas, a pessoa envia o projeto de SCI e o app encena a análise, carregando as plantas e os equipamentos extraídos do projeto P1045-SCI por `scripts/extrair-apresentacao.py` (imagens em `public/apresentacao`)
- `src/lib/map-equipamentos.js`: sistemas e equipamentos do MAP ou do plano de emergência. Lê as tabelas "Equipamento técnico | Localização" de cada edifício pela posição das colunas (quadros elétricos, gás, água, bocas-de-incêndio, extintores com a quantidade por local) e os sistemas citados no texto (iluminação de emergência, sinalização, carretéis, sinal de alarme, SADI). Testado com o Plano de Prevenção, Emergência e Evacuação do CEF (Anexo III do regulamento interno)
- `src/lib/anexos.js`: anexos dos registros guardados no IndexedDB (fotos reduzidas e arquivos originais). As fotos entram no PDF de cada registro e no anexo fotográfico do relatório formal; os originais seguem no ZIP
- `src/components/SairDaConta.jsx`: sair da conta com confirmação (no Perfil e em Empresa)
- `src/lib/map.js` e `src/components/ImportarMAP.jsx`: importação do MAP (Medidas de Autoproteção) em PDF. O texto é lido com o pdf.js e os dados (enquadramento, UT, categoria de risco, efetivo, RS, DS, equipa, contactos, medidas e simulacros) vão para revisão antes de salvar; aparecem em Empresa e no relatório formal
- `src/data/operacoes.js` e `src/components/Operacoes.jsx`: operações de manutenção de cada equipamento ou instalação (nome, periodicidade, referência técnica, última e próxima data), com catálogo por tipo. Um RS 4 ou RS 5 registra a operação feita, o resultado de cada item e um só relatório para todos, e recalcula as datas
- `src/lib/alertas.js`, `src/screens/Manutencoes.jsx` e `src/components/AlertasPopup.jsx`: manutenções periódicas e avisos por operação, antes do vencimento e semanais em atraso (pop-up no app; os e-mails ficam registrados até existir um servidor de envio)
- `src/components/`: marca, barra superior, folha inferior e toast

## Cargos, lixeira e backup

- **Cargos** (`src/lib/cargos.js`): cada pessoa tem um cargo que define o que pode fazer. Responsável de segurança (DL 220/2008, art. 6.º) pode tudo e muda os cargos em Empresa; delegado de segurança (art. 20.º) registra, rubrica, edita o cadastro, importa o MAP e exclui; técnico registra, rubrica e edita o cadastro; equipa de segurança registra e rubrica; consultor só consulta e exporta (as telas ficam em modo leitura). Para testar, troque de perfil em Perfil > Entrar como outra pessoa (Sofia Lemos é a consultora).
- **Excluir registros**: no fim do detalhe do registro, com motivo obrigatório. O registro vai para a Lixeira (`src/screens/Lixeira.jsx`), sai das listas, das exportações e dos avisos e pode ser restaurado; apagar de vez também remove as fotos e os anexos. Registros finalizados avisam que fazem parte do registo de segurança (art. 25.º, n.º 1, al. bb).
- **Vários edifícios** (`src/lib/edificios.js` e `src/components/TrocarEdificio.jsx`): toque no nome do edifício na Home (ou Empresa > Trocar de edifício). Cada edifício tem os próprios registros, equipamentos, plantas, MAP, prazos e lixeira; o aberto usa as chaves de sempre e os outros ficam como uma cópia no IndexedDB (`edificio:<id>`, no formato do backup). Trocar guarda o aberto, carrega o escolhido e recarrega o app. Um edifício novo abre vazio no primeiro acesso (manual, MAP ou pranchas). Cargos, tutorial e sessão valem para todos. Adicionar e remover: responsável e delegado.
- **Backup** (`src/lib/backup.js`, tela Backup na Home): um arquivo JSON com tudo o que o app guarda no aparelho (registros, lixeira, cadastro, operações, prazos, MAP, cargos e os arquivos do IndexedDB em base64). Baixar: quem pode exportar. Restaurar: só o responsável de segurança; substitui os dados e mantém a sessão.

## Atos em cadeia

Um registro pode obrigar a outro ato. Quando isso acontece, o app abre a folha "Próximos atos" com o
registro seguinte já preenchido (ou o prazo legal), a base no DL 220/2008 e a opção de dispensar, que
fica anotada. Os registros gerados têm as próprias regras, então a cadeia continua.
As regras ficam em `src/lib/atos.js`, a folha em `src/components/AtosEmCadeia.jsx` e os prazos em `src/lib/prazos.js`.

| Origem | Quando | Gera | Base |
| --- | --- | --- | --- |
| RS 7 ocorrência | no registro (quiz) | RS 5 dos equipamentos usados | art. 21.º, n.º 1, al. c) |
| RS 7 ocorrência | medidas salvas, cita bombeiros ou 112 | RS 8 com a cópia do relatório de intervenção | art. 21.º, n.º 1, al. c) |
| RS 8 emergência | ao registrar | RS 7 ocorrência | art. 21.º, n.º 1, al. c) |
| RS 8 | conclusão | RS 5 dos equipamentos usados (a pessoa escolhe quais) | art. 21.º, n.º 1, al. c) |
| RS 1 vistoria, inspeção ou fiscalização | entidade e relatório salvos | um RS 2 ou RS 3 por não conformidade, com o prazo do relatório | art. 19.º, n.º 7 |
| RS 1 inspeção | entidade e relatório salvos | prazo da próxima inspeção regular (6, 5, 4 ou 3 anos pela categoria de risco do MAP) | art. 19.º, n.os 4 e 5 |
| RS 4 ou RS 5 | intervenção com item não conforme ou com reservas | RS 2 ou RS 3 do item | art. 25.º, n.º 1 (alínea pelo tipo: q extintores, o deteção e alarme, r RIA...) |
| RS 2 ou RS 3 | intervenção (correção) feita | RS 4 ou RS 5 corretivo, com a intervenção copiada | art. 21.º, n.º 1, al. c) |
| RS 10 simulacro | avaliação com alarme ou extintores que falharam | RS 2 ou RS 3 | art. 25.º, n.º 1, als. o) e q) |
| RS 10 simulacro | avaliação com falhas de comportamento | RS 9 ação de formação | art. 21.º, n.º 1, al. d) e art. 25.º, n.º 1, al. ee) |
| RS 10 simulacro | medidas salvas | prazo do próximo simulacro (periodicidade do MAP) | art. 22.º, n.º 5 e art. 25.º, n.º 1, al. ff) |
| RS 6 modificação ou alteração | conclusão | prazo para rever as medidas de autoproteção | art. 22.º, n.os 2 e 3 |

## Arquitetura

Hoje o projeto é só o frontend: os dados ficam no `localStorage` e no IndexedDB e a leitura dos PDFs
roda no navegador (pdf.js). Os diagramas abaixo mostram a arquitetura de um produto real, com a stack
sugerida, o backend e os pontos em que a IA entra.

### Visão geral (componentes)

```mermaid
flowchart LR
  subgraph CLIENTE["Cliente: PWA (React 19 + Vite)"]
    UI["Telas<br/>Scanner, Registro, Planta,<br/>Equipamentos, Exportar"]
    SW["Service Worker<br/>cache + fila offline"]
    LOCAL[("IndexedDB<br/>cache local e<br/>fila de sincronização")]
    UI --> SW --> LOCAL
  end

  CDN["CDN<br/>CloudFront / Cloudflare<br/>(arquivos estáticos)"]

  subgraph BACK["Backend (AWS ou similar)"]
    GW["API Gateway / ALB<br/>HTTPS + rate limit"]
    API["API REST<br/>Node.js + NestJS<br/>(regras RN02/RN03, numeração RS,<br/>assinaturas, histórico)"]
    AUTH["Autenticação<br/>Keycloak / Cognito<br/>(JWT + perfis)"]
    FILA[["Fila de jobs<br/>Redis + BullMQ<br/>ou SQS"]]
    WORKER_DOC["Worker de documentos<br/>PDF, XLSX e ZIP<br/>(jsPDF / pdf-lib / exceljs)"]
    WORKER_IA["Worker de IA<br/>leitura de PDFs"]
    CRON["Agendador<br/>EventBridge / cron<br/>(manutenções a vencer)"]
  end

  subgraph DADOS["Dados"]
    PG[("PostgreSQL<br/>registros, etapas, equipamentos,<br/>assinantes, eventos, alertas")]
    S3[("Object Storage<br/>S3 / MinIO<br/>plantas, fotos, PDFs gerados")]
    REDIS[("Redis<br/>cache e sessões")]
  end

  subgraph IA["IA"]
    OCR["Extração de texto<br/>pdf.js / pdfplumber<br/>+ OCR (Tesseract / Textract)"]
    LLM["Modelo multimodal<br/>(Claude com visão)<br/>saída JSON estruturada"]
  end

  subgraph NOTIF["Notificações"]
    MAIL["E-mail<br/>SES / SendGrid"]
    PUSH["Web Push<br/>(VAPID)"]
  end

  CLIENTE -- "HTML, JS, CSS" --> CDN
  SW -- "HTTPS + JWT" --> GW --> API
  API --> AUTH
  API --> PG
  API --> REDIS
  UI -. "upload direto<br/>(URL pré-assinada)" .-> S3
  API -- "gera URL" --> S3
  API -- "enfileira" --> FILA
  FILA --> WORKER_IA
  FILA --> WORKER_DOC
  WORKER_IA --> S3
  WORKER_IA --> OCR
  WORKER_IA --> LLM
  WORKER_IA -- "itens e posições<br/>(para revisão)" --> PG
  WORKER_DOC --> PG
  WORKER_DOC --> S3
  CRON --> API
  API --> MAIL
  API --> PUSH
  PUSH -.-> CLIENTE
  API -. "SSE / WebSocket<br/>(job concluído)" .-> CLIENTE
```

### Onde a IA entra

A IA é chamada em dois momentos, sempre fora da tela do usuário (job assíncrono) e com revisão
humana antes de gravar no cadastro, como já acontece hoje em `ImportarQuantitativo.jsx`.

1. **Quantitativo de equipamentos em PDF:** extrai tipo, quantidade, andar e código de cada linha.
2. **Planta baixa do edifício:** lê os códigos escritos na prancha e a posição de cada símbolo.

Um terceiro uso é opcional: sugerir a anomalia a partir da foto, no registro RS 3.

```mermaid
sequenceDiagram
  autonumber
  actor U as Técnica de segurança
  participant PWA as PWA
  participant API as API (NestJS)
  participant S3 as S3
  participant Q as Fila (BullMQ)
  participant W as Worker de IA
  participant LLM as Claude (visão)
  participant DB as PostgreSQL

  U->>PWA: envia quantitativo.pdf ou planta.pdf
  PWA->>API: POST /uploads (tipo, andar)
  API-->>PWA: URL pré-assinada + id do job
  PWA->>S3: PUT do arquivo
  S3-->>API: evento "arquivo criado"
  API->>Q: enfileira job (id, tipo, andar)
  API-->>PWA: 202 Accepted (status: processando)

  Q->>W: entrega o job
  W->>S3: baixa o PDF
  W->>W: tenta extrair texto (pdf.js)

  alt PDF com texto (caminho barato)
    W->>W: regex e catálogo de tipos<br/>(lógica de quantitativo.js)
  else PDF escaneado ou texto ambíguo
    W->>W: rasteriza a página (2400 px)<br/>e faz OCR
    W->>LLM: imagem + texto + schema JSON<br/>(tipos, prefixos, andares)
    LLM-->>W: itens, quantidades e posições (x, y de 0 a 1)
  end

  opt Planta baixa
    W->>LLM: imagem da prancha + lista de códigos cadastrados
    LLM-->>W: códigos lidos e posição de cada um
    W->>W: valida: código existe? está em outro andar?
  end

  W->>DB: grava resultado como "em revisão"
  W-->>API: job concluído
  API-->>PWA: SSE: "leitura pronta"
  PWA->>U: mostra a lista para conferir (como hoje)
  U->>PWA: ajusta e confirma
  PWA->>API: POST /equipamentos/importar
  API->>DB: cadastra equipamentos e posições<br/>(+ evento no histórico)
```

Boas práticas desse fluxo:

- **Texto primeiro, IA depois:** o PDF com texto é lido sem custo (como já funciona hoje); o modelo só é chamado quando o PDF é escaneado ou a leitura vem incompleta.
- **Saída estruturada:** o modelo responde em JSON validado por schema, com os tipos e prefixos de `quantitativo.js` como lista fechada.
- **Nada entra direto no cadastro:** o resultado fica "em revisão" até a pessoa confirmar.
- **Idempotência e custo:** o job guarda o hash do arquivo, então o mesmo PDF não é lido duas vezes.

### Fluxo de registro e manutenção (fora da IA)

```mermaid
sequenceDiagram
  autonumber
  actor T as Técnico
  participant PWA as PWA (offline first)
  participant API as API
  participant DB as PostgreSQL
  participant S3 as S3
  participant CRON as Agendador
  participant N as SES e Web Push

  T->>PWA: escaneia o QR (SA:EX-014)
  PWA->>PWA: monta o RS 5 ou RS 3 já preenchido
  alt Sem rede
    PWA->>PWA: guarda na fila (IndexedDB)
  else Com rede
    PWA->>API: POST /registros
  end
  Note over PWA,API: ao voltar a rede, o Service Worker<br/>reenvia a fila (Background Sync)
  PWA->>S3: foto do relatório (URL pré-assinada)
  API->>DB: registro + etapas + evento
  API->>N: pede assinatura aos assinantes
  N-->>T: Web Push e e-mail

  loop todo dia
    CRON->>API: verifica manutenções a vencer
    API->>DB: elementos com 60, 30, 15 e 7 dias
    API->>N: e-mail aos responsáveis + push
    API->>DB: grava aviso enviado (evita repetir)
  end
```

### Stack sugerida e correspondência com o código atual

| Camada | Hoje (hackathon) | Em produção |
| --- | --- | --- |
| Frontend | React 19, Vite, motion | o mesmo, como PWA com Service Worker (Workbox) |
| Cadastros e registros | `localStorage` (`sa:registros-v4`, `sa:elementos-v1`) | **PostgreSQL** com tabelas `registro`, `etapa`, `assinante`, `evento`, `elemento`, `alerta_log` |
| Plantas e fotos | IndexedDB (`db.js`) | **S3** (ou MinIO) com URL pré-assinada; IndexedDB só como cache offline |
| Leitura de PDF | pdf.js no navegador (`pdf-leitura.js`, `quantitativo.js`) | **worker de IA** com pdf.js/OCR e modelo multimodal quando preciso |
| Posição na planta | códigos lidos do texto da prancha (`planta-envio.js`) | o mesmo, mais leitura de símbolos por visão quando não há código |
| Login | e-mail e senha de mentira (`storage.js`) | **Keycloak ou Cognito** (JWT, perfis e papéis) |
| Alertas | pop-up e log local (`alertas.js`) | **agendador** + **SES** (e-mail) + **Web Push** |
| Exportação | jsPDF, XLSX e ZIP no navegador (`exportar.js`) | no navegador para poucos registros; **worker de documentos** para períodos grandes |
| Offline | fila no `localStorage` | Service Worker + Background Sync, com resolução de conflito no servidor |
| Observabilidade | nenhuma | logs estruturados, Sentry e métricas (Prometheus/Grafana ou CloudWatch) |
