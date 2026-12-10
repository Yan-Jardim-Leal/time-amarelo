# Modelo de dados

Banco **PostgreSQL**. Arquivos binários (plantas, fotos, PDFs) ficam no S3/MinIO; o banco guarda só a referência (`s3_key`) e o hash.

## Tabelas
| Tabela | Para que serve | Campos-chave |
|--------|----------------|--------------|
| `elemento` | Equipamento ou instalação (extintor, porta CF...) | `codigo` único (ex.: `EX-014`), `tipo`, `andar`, posição `pos_x`/`pos_y` na planta, `proxima_manutencao` |
| `registro` | Uma entrada num livro RS1 a RS10 | `livro`, `numero` sequencial por livro, campos oficiais, `resolucao`, `status`, `id_local` (idempotência offline) |
| `etapa` | Passos do registro (abertura, intervenção, fecho) | `registro_id`, `ordem`, `status` |
| `assinante` | Quem precisa assinar e como assinou | `modo` (app ou manual), `arquivo_id` do documento rubricado |
| `evento` | Histórico imutável de movimentações | `tipo`, `usuario_id`, `dados` (jsonb), `ocorrido_em` |
| `arquivo` | Planta, foto, relatório ou exportação | `s3_key`, `sha256` (evita reler o mesmo PDF), `tipo` |
| `alerta_log` | Alertas já enviados | `dias_antes` (60/30/15/7), `canal`, evita duplicar |

## Relacionamentos principais
- Um `elemento` tem muitos `registro`s e muitos `alerta_log`s, e pode estar posicionado numa planta (`arquivo`).
- Um `registro` tem uma ou mais `etapa`s, um ou mais `evento`s, e zero ou mais `assinante`s e `arquivo`s.
- Um `assinante` que assinou à mão aponta para o `arquivo` do documento rubricado.

## Diagrama ER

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
