# Diagramas

Todos em Mermaid, renderizados direto pelo GitHub. **Roxo com ⚡ = momento em que a IA é chamada.** Linha tracejada = chamada assíncrona.

- [1. Componentes e implantação (C4 nível 2)](#1-componentes-e-implantação-c4-nível-2)
- [2. Sequência: importação com IA e revisão humana](#2-sequência-importação-com-ia-e-revisão-humana)
- [3. Sequência: registro por QR, offline-first, assinatura e alertas](#3-sequência-registro-por-qr-offline-first-assinatura-e-alertas)
- [4. ER do banco de dados](#4-er-do-banco-de-dados)
- [5. Casos de uso (UML)](#5-casos-de-uso-uml)

## 1. Componentes e implantação (C4 nível 2)

```mermaid
flowchart LR
  %% ===== CLIENTE =====
  subgraph CLI["📱 Cliente"]
    direction TB
    PWA["PWA React 19 + Vite"]
    SW["Service Worker<br/>Workbox + Background Sync"]
    IDB[("IndexedDB<br/>fila offline")]
    PWA <-->|lê/grava| IDB
    PWA -->|registra| SW
    SW -->|reenvia fila| IDB
  end

  CDN["CDN<br/>CloudFront/Cloudflare"]

  %% ===== BORDA =====
  subgraph EDGE["🛡️ Borda"]
    GW["API Gateway / ALB<br/>HTTPS + rate limit"]
  end

  %% ===== BACKEND =====
  subgraph BE["⚙️ Backend"]
    direction TB
    API["API REST<br/>NestJS"]
    AUTH["Keycloak / Cognito<br/>JWT + papéis"]
    SCH["Agendador diário<br/>EventBridge / cron"]
    DOCW["Worker de documentos<br/>PDF · XLSX · ZIP"]
  end

  %% ===== DADOS =====
  subgraph DATA["🗄️ Dados"]
    direction TB
    PG[("PostgreSQL")]
    RD[("Redis<br/>cache + sessões")]
    Q[("Fila BullMQ / SQS")]
    S3[("S3 / MinIO<br/>plantas, fotos, PDFs")]
  end

  %% ===== IA =====
  subgraph AI["🤖 IA (assíncrona, com revisão humana)"]
    direction TB
    AIW["Worker de IA"]
    TXT["Extração de texto<br/>pdf.js / pdfplumber + regex"]
    OCR["OCR<br/>Tesseract / Textract"]
    LLM["Claude com visão<br/>saída em schema JSON"]
  end

  %% ===== NOTIFICAÇÕES =====
  subgraph NOT["🔔 Notificações e tempo real"]
    direction TB
    MAIL["SES / SendGrid"]
    PUSH["Web Push (VAPID)"]
    RT["SSE / WebSocket"]
  end

  OBS["📈 Observabilidade<br/>logs, Sentry, Prometheus/Grafana"]

  %% ----- fluxos -----
  PWA -->|HTTPS estáticos| CDN
  PWA -->|HTTPS REST + JWT| GW
  PWA -->|login OIDC| AUTH
  PWA -->|S3 PUT pré-assinado| S3
  GW -->|encaminha| API
  API -->|valida JWT| AUTH
  API -->|SQL| PG
  API -->|cache| RD
  API -->|URL pré-assinada| S3
  S3 -.->|evento upload| API
  API -.->|enfileira job| Q
  SCH -.->|dispara 1x/dia| API
  Q -.->|consome| DOCW
  Q -.->|consome| AIW
  DOCW -->|S3 PUT| S3
  DOCW -->|SQL| PG
  AIW -->|S3 GET| S3
  AIW -->|1º caminho barato| TXT
  AIW -.->|"⚡ só se escaneado/incompleto"| OCR
  OCR -.->|"⚡ CHAMA IA"| LLM
  AIW -->|grava 'em revisão'| PG
  API -.->|job concluído| RT
  RT -.->|SSE| PWA
  API -.->|alertas 60/30/15/7 d| MAIL
  API -.->|alertas| PUSH
  PUSH -.->|push| SW
  BE -.->|métricas/erros| OBS
  AI -.->|métricas/erros| OBS

  %% ----- estilos por camada -----
  classDef cli fill:#E3F2FD,stroke:#1565C0,color:#0D47A1
  classDef edge fill:#ECEFF1,stroke:#455A64,color:#263238
  classDef be fill:#E8F5E9,stroke:#2E7D32,color:#1B5E20
  classDef data fill:#FFF8E1,stroke:#F9A825,color:#5D4037
  classDef ai fill:#F3E5F5,stroke:#8E24AA,color:#4A148C
  classDef aiHot fill:#E1BEE7,stroke:#6A1B9A,stroke-width:3px,color:#4A148C
  classDef not fill:#FCE4EC,stroke:#C2185B,color:#880E4F
  classDef obs fill:#F5F5F5,stroke:#9E9E9E,color:#424242
  class PWA,SW,IDB,CDN cli
  class GW edge
  class API,AUTH,SCH,DOCW be
  class PG,RD,Q,S3 data
  class AIW,TXT,OCR ai
  class LLM aiHot
  class MAIL,PUSH,RT not
  class OBS obs
  style CLI fill:#F5FAFF,stroke:#1565C0
  style EDGE fill:#FAFAFA,stroke:#455A64
  style BE fill:#F6FBF6,stroke:#2E7D32
  style DATA fill:#FFFDF5,stroke:#F9A825
  style AI fill:#FBF5FC,stroke:#8E24AA,stroke-width:3px
  style NOT fill:#FFF7FA,stroke:#C2185B

  %% ----- legenda -----
  subgraph LEG["Legenda"]
    direction TB
    L1["Cliente"]:::cli
    L2["Backend"]:::be
    L3[("Dados")]:::data
    L4["IA"]:::ai
    L5["Notificações"]:::not
    L6["⚡ = ponto onde o modelo de IA é chamado"]:::aiHot
    L7["- - -> = assíncrono"]:::obs
  end
```

Camadas do Vigora por cor. A IA fica isolada num worker assíncrono, e o modelo (⚡) só é chamado quando a extração barata de texto falha.

## 2. Sequência: importação com IA e revisão humana

```mermaid
sequenceDiagram
  autonumber
  actor U as Técnico / Coordenador
  participant P as PWA
  participant G as API Gateway
  participant A as API NestJS
  participant S as S3
  participant Q as Fila BullMQ
  participant W as Worker de IA
  participant O as OCR
  participant C as Claude (visão)
  participant DB as PostgreSQL

  U->>P: Escolhe quantitativo ou planta (PDF/imagem)
  P->>G: POST /uploads (HTTPS + JWT)
  G->>A: encaminha
  A-->>P: URL pré-assinada
  P->>S: S3 PUT (upload direto)
  S--)A: evento ObjectCreated
  A->>DB: busca hash do arquivo
  alt hash já processado
    A-->>P: reaproveita resultado anterior
  else arquivo novo
    A-)Q: enfileira job (tipo, hash, andar)
    A-->>P: 202 Accepted (jobId)
    Q-)W: entrega job
    W->>S: S3 GET arquivo
    W->>W: extrai texto (pdf.js/pdfplumber) + regex + catálogo
    alt PDF com texto e leitura completa
      Note over W: Caminho barato, SEM IA
    else PDF escaneado ou leitura incompleta
      rect rgb(225, 190, 231)
        Note over W,C: ⚡ IA CHAMADA AQUI (job assíncrono)
        W->>W: rasteriza página (~2400 px)
        W->>O: OCR (Tesseract/Textract)
        O-->>W: texto + caixas
        alt quantitativo
          W->>C: imagem + OCR + schema JSON (prefixos EX, HD, LE, DF, AM, AS, SP, PCF, SN)
        else planta baixa
          W->>DB: lista de códigos cadastrados
          W->>C: imagem + códigos cadastrados + schema JSON
        end
        C-->>W: JSON {tipo, qtd, andar, código, x, y}
        W->>W: valida schema, código existente e andar
      end
    end
    W->>DB: grava itens "em revisão" + hash
    W--)A: job concluído
    A--)P: SSE "leitura pronta"
    U->>P: Confere e corrige itens
    P->>A: POST /revisoes/{jobId}/confirmar
    A->>DB: cadastra elementos (e posições na planta)
    A-->>P: 201 Created
  end
```

Upload direto ao S3, job assíncrono e resposta 202. O retângulo roxo marca onde a IA é chamada (só no PDF escaneado ou incompleto); nada é cadastrado sem a confirmação humana.

## 3. Sequência: registro por QR, offline-first, assinatura e alertas

```mermaid
sequenceDiagram
  autonumber
  actor T as Técnico
  participant P as PWA
  participant SW as Service Worker
  participant I as IndexedDB
  participant A as API NestJS
  participant S as S3
  participant Q as Fila BullMQ
  participant W as Worker de IA
  participant DB as PostgreSQL
  participant N as SES / Web Push
  actor B as Assinante
  participant SC as Agendador diário

  T->>P: Escaneia QR "SA:EX-014"
  P->>I: busca elemento em cache
  I-->>P: EX-014, andar, instalação
  T->>P: Escolhe RS5 (manutenção) ou RS3 (anomalia), formulário já preenchido
  T->>P: Tira foto
  opt RS3 com sugestão de anomalia (opcional)
    rect rgb(225, 190, 231)
      Note over P,W: ⚡ IA CHAMADA AQUI, só depois da sync e em job assíncrono
      P--)A: foto enviada (após sync)
      A-)Q: enfileira "sugerir anomalia"
      Q-)W: job
      W-->>DB: sugestão "em revisão"
      A--)P: SSE sugestão pronta, técnico aceita ou edita
    end
  end
  P->>I: grava registro + foto na fila (id local)
  P->>SW: registra Background Sync
  alt offline
    P-->>T: "Salvo no celular, será sincronizado"
  else rede volta
    SW->>I: lê fila
    SW->>A: POST /registros (HTTPS + JWT, chave de idempotência)
    A->>DB: numera RS, cria registro, etapa e evento
    A-->>SW: 201 + URL pré-assinada da foto
    SW->>S: S3 PUT foto
    SW->>A: confirma anexo
    SW->>I: remove da fila
  end
  A->>DB: cria assinantes pendentes
  A--)N: pedido de assinatura (e-mail + push)
  N--)B: notificação
  alt assina no app
    B->>A: POST /assinaturas
  else assinou à mão
    B->>S: S3 PUT documento assinado
    B->>A: anexa documento
  end
  A->>DB: evento "assinado" no histórico

  Note over SC,N: Todo dia
  SC-)A: dispara verificação
  A->>DB: manutenções que vencem em 60/30/15/7 dias
  A->>DB: confere alerta_log (evita duplicar)
  A--)N: e-mail + Web Push
  A->>DB: grava alerta_log
  N--)T: alerta (e pop-up ao abrir o app)
```

Registro por QR salvo no IndexedDB e sincronizado por Background Sync, depois foto, assinaturas e alertas diários. A IA só entra no opcional do RS3, depois da sincronização.

## 4. ER do banco de dados

```mermaid
erDiagram
  ELEMENTO ||--o{ REGISTRO : "é alvo de"
  ELEMENTO ||--o{ ALERTA_LOG : "gera"
  ELEMENTO }o--o| ARQUIVO : "posicionado na planta"
  REGISTRO ||--|{ ETAPA : "tem"
  REGISTRO ||--o{ ASSINANTE : "exige"
  REGISTRO ||--|{ EVENTO : "histórico"
  REGISTRO ||--o{ ARQUIVO : "anexa"
  ETAPA ||--o{ ASSINANTE : "assinada em"
  ASSINANTE |o--o| ARQUIVO : "doc assinado à mão"
  REGISTRO ||--o{ ALERTA_LOG : "originou"

  ELEMENTO {
    uuid id PK
    string codigo UK "ex.: EX-014"
    string tipo "EX HD LE DF AM AS SP PCF SN"
    string instalacao
    string andar
    float pos_x "0 a 1"
    float pos_y "0 a 1"
    uuid planta_id FK "arquivo"
    int periodicidade_dias
    date proxima_manutencao
    string status "ativo, em_revisao"
  }
  REGISTRO {
    uuid id PK
    string livro "RS1 a RS10"
    string numero UK "ex.: RS5-2026-0042"
    uuid elemento_id FK
    date data
    string ref_relatorio
    text descricao "anomalia ou ação"
    string local
    string entidade_nome_funcao
    decimal custo
    text resolucao "obrigatória ao fechar"
    string status "aberto, pendente, fechado"
    uuid id_local UK "idempotência offline"
    timestamp criado_em
  }
  ETAPA {
    uuid id PK
    uuid registro_id FK
    int ordem
    string nome
    string status
    timestamp concluida_em
  }
  ASSINANTE {
    uuid id PK
    uuid registro_id FK
    uuid etapa_id FK
    string usuario_id "Keycloak/Cognito"
    string papel
    string modo "app, manual"
    uuid arquivo_id FK "se manual"
    timestamp assinado_em
  }
  EVENTO {
    uuid id PK
    uuid registro_id FK
    string tipo "criado, assinado, fechado..."
    string usuario_id
    jsonb dados
    timestamp ocorrido_em
  }
  ARQUIVO {
    uuid id PK
    uuid registro_id FK "nullable"
    string tipo "planta, foto, relatorio, export"
    string s3_key UK
    string sha256 "evita reler o mesmo PDF"
    string mime
    string andar
    timestamp enviado_em
  }
  ALERTA_LOG {
    uuid id PK
    uuid elemento_id FK
    uuid registro_id FK "nullable"
    int dias_antes "60, 30, 15, 7"
    string canal "popup, email, push"
    timestamp enviado_em
  }
```

Sete tabelas com chaves e cardinalidades. Detalhes em [Modelo de dados](Modelo-de-dados).

## 5. Casos de uso (UML)

```mermaid
flowchart LR
  TEC(["👤 Técnico de segurança"])
  BRI(["👤 Brigadista"])
  COO(["👤 Coordenador da brigada"])
  SCH(["⏰ Sistema (agendador)"])
  IA(["🤖 Serviço de IA"])

  subgraph VIG["Vigora (PWA de Registros de Segurança)"]
    direction TB
    UC1(["Escanear QR do equipamento"])
    UC2(["Registrar manutenção RS5"])
    UC3(["Registrar anomalia RS3"])
    UC4(["Trabalhar offline e sincronizar"])
    UC5(["Fechar pendência<br/>(resolução + foto do relatório)"])
    UC6(["Assinar registro<br/>(app ou documento anexado)"])
    UC7(["Consultar histórico"])
    UC8(["Ver planta baixa e equipamentos"])
    UC9(["Importar quantitativo / planta"])
    UC10(["Revisar e confirmar leitura da IA"])
    UC11(["Exportar registros<br/>PDF · XLSX · ZIP"])
    UC12(["Receber alertas<br/>pop-up, e-mail, push"])
    UC13(["Gerar alertas 60/30/15/7 dias"])
    UC14(["⚡ Ler quantitativo/planta com IA"])
    UC15(["⚡ Sugerir anomalia pela foto (opcional)"])
  end

  TEC --- UC1 & UC2 & UC3 & UC5 & UC6 & UC8 & UC12
  BRI --- UC1 & UC3 & UC6 & UC7 & UC8 & UC12
  COO --- UC6 & UC7 & UC9 & UC10 & UC11 & UC12
  SCH --- UC13
  IA --- UC14 & UC15

  UC2 -.->|"«include»"| UC1
  UC3 -.->|"«include»"| UC1
  UC2 -.->|"«include»"| UC4
  UC3 -.->|"«include»"| UC4
  UC9 -.->|"«include»"| UC14
  UC14 -.->|"«include»"| UC10
  UC15 -.->|"«extend»"| UC3
  UC13 -.->|"«include»"| UC12

  classDef actor fill:#FFFFFF,stroke:#37474F,stroke-width:2px,color:#263238
  classDef uc fill:#E8F5E9,stroke:#2E7D32,color:#1B5E20
  classDef ucAI fill:#E1BEE7,stroke:#6A1B9A,stroke-width:3px,color:#4A148C
  classDef ucNot fill:#FCE4EC,stroke:#C2185B,color:#880E4F
  class TEC,BRI,COO,SCH,IA actor
  class UC1,UC2,UC3,UC4,UC5,UC6,UC7,UC8,UC9,UC11 uc
  class UC10,UC14,UC15 ucAI
  class UC12,UC13 ucNot
  style VIG fill:#FAFAFA,stroke:#455A64
```

Atores e casos de uso. Os casos em roxo com ⚡ envolvem a IA, sempre seguidos de revisão humana.

## Suposições
- Uploads e eventos do S3 passam pela mesma API NestJS (não há serviço separado de ingestão).
- O agendador chama a API, que decide e envia os alertas; não há worker de notificações à parte.
- A sugestão de anomalia (RS3) roda só depois da sincronização, porque a IA nunca é chamada offline nem na tela.
- Usuários e papéis ficam no Keycloak/Cognito; as tabelas guardam só o `usuario_id`.
- O Mermaid não tem diagrama de casos de uso nativo, por isso o 5 usa flowchart no estilo UML.
