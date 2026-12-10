import { ondeFica } from './elementos-store'
import { empresa } from '../data/mock'

/*
 * QR codes dos equipamentos.
 *
 * Conteúdo do QR: "SA:EX-014". A leitura também aceita só o código ("EX-014") ou um
 * endereço com ?eq=EX-014, para etiquetas que abram o app direto pela câmera do celular.
 */

export const conteudoQR = (id) => `SA:${id}`

/** Código do equipamento a partir do texto lido no QR. */
export function codigoDoQR(texto) {
  const t = String(texto || '').trim()
  try {
    const url = new URL(t)
    const eq = url.searchParams.get('eq')
    if (eq) return eq.toUpperCase()
  } catch {
    // não é endereço
  }
  return t.replace(/^SA:/i, '').trim().toUpperCase()
}

/* ---------- Leitura ---------- */

let jsQR
const carregarJsQR = async () => (jsQR ??= (await import('jsqr')).default)

function lerDoCanvas(ctx, largura, altura) {
  const img = ctx.getImageData(0, 0, largura, altura)
  const r = jsQR(img.data, largura, altura, { inversionAttempts: 'attemptBoth' })
  return r?.data || null
}

/**
 * Lê QR codes do vídeo da câmera. Usa o leitor nativo do navegador quando existe
 * (Chrome no Android) e, nos demais (iPhone, computador), o jsQR quadro a quadro.
 * Devolve uma função para parar.
 */
export async function lerDoVideo(video, onLido) {
  let ativo = true
  let detector = null
  if ('BarcodeDetector' in window) {
    try {
      const formatos = await window.BarcodeDetector.getSupportedFormats?.()
      if (!formatos || formatos.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    } catch {
      detector = null
    }
  }
  if (!detector) await carregarJsQR()

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  async function quadro() {
    if (!ativo) return
    if (video.readyState >= 2 && video.videoWidth) {
      try {
        let texto = null
        if (detector) {
          const [c] = await detector.detect(video)
          texto = c?.rawValue || null
        } else {
          // Reduz o quadro: o jsQR fica rápido e ainda lê etiquetas a um palmo de distância
          const escala = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight))
          canvas.width = Math.round(video.videoWidth * escala)
          canvas.height = Math.round(video.videoHeight * escala)
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          texto = lerDoCanvas(ctx, canvas.width, canvas.height)
        }
        if (texto && ativo && onLido(texto) !== false) {
          ativo = false
          return
        }
      } catch {
        // quadro ainda não disponível
      }
    }
    setTimeout(quadro, 180)
  }
  quadro()
  return () => {
    ativo = false
  }
}

/** Lê o QR de uma foto (arquivo de imagem). Devolve o texto ou null. */
export async function lerDaFoto(arquivo) {
  await carregarJsQR()
  const bitmap = await createImageBitmap(arquivo)
  // Tenta em dois tamanhos: fotos grandes demais ou pequenas demais atrapalham o jsQR
  for (const lado of [1200, 2000]) {
    const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * escala)
    canvas.height = Math.round(bitmap.height * escala)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const texto = lerDoCanvas(ctx, canvas.width, canvas.height)
    if (texto) return texto
  }
  return null
}

/* ---------- Geração e etiquetas ---------- */

export async function qrDataURL(texto, largura = 512) {
  const QRCode = (await import('qrcode')).default
  return QRCode.toDataURL(texto, { errorCorrectionLevel: 'M', margin: 1, width: largura, color: { dark: '#1f1d1a', light: '#ffffff' } })
}

const lat = (texto) =>
  [...String(texto ?? '')]
    .map((c) => {
      if (c.charCodeAt(0) <= 255) return c
      const n = c.normalize('NFKC')
      return n.charCodeAt(0) <= 255 ? n : ''
    })
    .join('')

// Folha A4: etiquetas pequenas (3 x 8) ou grandes (2 x 3)
export const TAMANHOS = {
  pequena: { nome: 'Pequenas', desc: '24 por folha, 62 x 33 mm', colunas: 3, linhas: 8 },
  grande: { nome: 'Grandes', desc: '6 por folha, 94 x 88 mm', colunas: 2, linhas: 3 },
}

/** PDF com as etiquetas de QR dos elementos, prontas para recortar e colar. */
export async function gerarEtiquetas(elementos, tamanho = 'pequena') {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const t = TAMANHOS[tamanho]
  const M = 10
  const gap = 2
  const w = (210 - 2 * M - gap * (t.colunas - 1)) / t.colunas
  const h = (297 - 2 * M - gap * (t.linhas - 1)) / t.linhas
  const porFolha = t.colunas * t.linhas
  const qrs = await Promise.all(elementos.map((e) => qrDataURL(conteudoQR(e.id), tamanho === 'grande' ? 600 : 360)))

  elementos.forEach((e, i) => {
    if (i > 0 && i % porFolha === 0) doc.addPage()
    const n = i % porFolha
    const x = M + (n % t.colunas) * (w + gap)
    const y = M + Math.floor(n / t.colunas) * (h + gap)

    // Linha de recorte tracejada
    doc.setDrawColor(170, 168, 160)
    doc.setLineWidth(0.2)
    doc.setLineDashPattern([1.2, 1.2], 0)
    doc.roundedRect(x, y, w, h, 2, 2)
    doc.setLineDashPattern([], 0)

    if (tamanho === 'grande') {
      doc.setFillColor(247, 181, 0)
      doc.roundedRect(x, y, w, 9, 2, 2, 'F')
      doc.rect(x, y + 5, w, 4, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(31, 29, 26)
      doc.text('SINAL AMARELO', x + 4, y + 6)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.5)
      doc.text(lat(empresa.nome), x + w - 4, y + 6, { align: 'right' })
      const lado = 50
      doc.addImage(qrs[i], 'PNG', x + (w - lado) / 2, y + 11, lado, lado)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(18)
      doc.text(e.id, x + w / 2, y + 68, { align: 'center' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.text(lat(`${e.tipo}${e.detalhe ? `, ${e.detalhe}` : ''}`), x + w / 2, y + 73.5, { align: 'center', maxWidth: w - 8 })
      doc.setTextColor(102, 99, 91)
      doc.setFontSize(7)
      doc.text(lat(ondeFica(e)), x + w / 2, y + 78.5, { align: 'center', maxWidth: w - 8 })
      doc.text(lat('Leia com o app para ver o histórico e registrar.'), x + w / 2, y + h - 3.5, { align: 'center' })
    } else {
      const lado = h - 5
      doc.addImage(qrs[i], 'PNG', x + 2, y + 2.5, lado, lado)
      const tx = x + lado + 4
      const tw = w - lado - 6
      doc.setFillColor(247, 181, 0)
      doc.rect(tx, y + 3, tw, 4.2, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(5.8)
      doc.setTextColor(31, 29, 26)
      doc.text('SINAL AMARELO', tx + 1, y + 6)
      doc.setFontSize(11)
      doc.text(e.id, tx, y + 13)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.3)
      doc.text(doc.splitTextToSize(lat(e.tipo), tw).slice(0, 2), tx, y + 17)
      doc.setTextColor(102, 99, 91)
      doc.setFontSize(5.6)
      doc.text(doc.splitTextToSize(lat(ondeFica(e)), tw).slice(0, 3), tx, y + 23)
    }
  })
  return doc
}

/** Imprime as etiquetas (abre o diálogo de impressão do sistema). */
export async function imprimirEtiquetas(elementos, tamanho = 'pequena') {
  const [{ imprimirURL }, doc] = await Promise.all([import('./pdf'), gerarEtiquetas(elementos, tamanho)])
  doc.autoPrint()
  imprimirURL(doc.output('bloburl'))
}

/** Baixa as etiquetas em PDF. */
export async function baixarEtiquetas(elementos, tamanho = 'pequena', nome = 'qr-codes.pdf') {
  const doc = await gerarEtiquetas(elementos, tamanho)
  doc.save(nome)
}
