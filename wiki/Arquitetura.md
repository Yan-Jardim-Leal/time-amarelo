# Arquitetura

Visão da arquitetura alvo de produção. O diagrama de componentes está em [Diagramas](Diagramas#1-componentes-e-implantação-c4-nível-2).

## Camadas e stack

| Camada | Componente | Tecnologia |
|--------|-----------|------------|
| Cliente | PWA | React 19 + Vite |
| Cliente | Offline | Service Worker (Workbox) com Background Sync, IndexedDB |
| Entrega | Estáticos | CDN (CloudFront / Cloudflare) |
| Borda | Entrada | API Gateway / ALB com HTTPS e rate limit |
| Backend | API REST | Node.js + NestJS (regras, numeração dos RS, assinaturas, histórico) |
| Backend | Autenticação | Keycloak ou Cognito (JWT, perfis e papéis) |
| Backend | Agendador | EventBridge ou cron, diário |
| Backend | Worker de documentos | Gera PDF, XLSX e ZIP |
| Dados | Banco | PostgreSQL |
| Dados | Cache e sessões | Redis |
| Dados | Arquivos | S3 ou MinIO, upload direto por URL pré-assinada |
| Dados | Fila de jobs | Redis + BullMQ (ou SQS) |
| IA | Worker de IA | pdf.js / pdfplumber, OCR (Tesseract / Textract), Claude com visão |
| Notificações | E-mail | SES ou SendGrid |
| Notificações | Push | Web Push (VAPID) |
| Tempo real | Aviso de job | SSE ou WebSocket |
| Observabilidade | Logs e métricas | Logs estruturados, Sentry, Prometheus/Grafana ou CloudWatch |

## Decisões principais
- **Offline-first.** O registro é gravado primeiro no IndexedDB e enviado pelo Background Sync com chave de idempotência, para nunca duplicar.
- **Upload direto ao S3.** Fotos, plantas e PDFs não passam pela API; ela só emite URLs pré-assinadas.
- **Trabalho pesado em fila.** Exportações e leitura com IA são jobs assíncronos; a API responde `202` e avisa por SSE quando termina.
- **Numeração no servidor.** A sequência de cada livro RS é atribuída pela API na sincronização, nunca no celular.
- **Histórico imutável.** Toda mudança vira um `evento`, que alimenta o histórico de movimentações.
- **Alertas sem duplicar.** O agendador consulta o `alerta_log` antes de enviar.

## Fluxos documentados
- Importação com IA e revisão humana: [diagrama 2](Diagramas#2-sequência-importação-com-ia-e-revisão-humana)
- Registro por QR offline, assinatura e alertas: [diagrama 3](Diagramas#3-sequência-registro-por-qr-offline-first-assinatura-e-alertas)
