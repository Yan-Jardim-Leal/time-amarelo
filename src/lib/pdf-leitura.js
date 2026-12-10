// Leitura de PDFs com o pdf.js, carregado só quando alguém envia um arquivo.

let carregando

export function carregarPdfjs() {
  carregando ??= import('pdfjs-dist').then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    return pdfjs
  })
  return carregando
}

export async function abrirPDF(arquivo) {
  const pdfjs = await carregarPdfjs()
  return pdfjs.getDocument({ data: await arquivo.arrayBuffer() }).promise
}

/**
 * Texto de uma página com a posição de cada trecho (0 a 1, origem no canto superior esquerdo).
 */
export async function textoDaPagina(pagina) {
  const vp = pagina.getViewport({ scale: 1 })
  const conteudo = await pagina.getTextContent()
  return conteudo.items
    .filter((it) => it.str?.trim())
    .map((it) => {
      const [x, y] = vp.convertToViewportPoint(it.transform[4], it.transform[5])
      const h = Math.abs(it.transform[3]) || it.height || 0
      return {
        texto: it.str,
        x: x / vp.width,
        y: y / vp.height,
        largura: (it.width || 0) / vp.width,
        altura: h / vp.height,
      }
    })
}

/** Todas as linhas de texto do PDF, juntando trechos que estão na mesma altura. */
export async function linhasDoPDF(arquivo) {
  const pdf = await abrirPDF(arquivo)
  const linhas = []
  const porPagina = [] // trechos com posição, para quem precisa ler tabelas e colunas
  for (let p = 1; p <= pdf.numPages; p++) {
    const trechos = await textoDaPagina(await pdf.getPage(p))
    porPagina.push(trechos.map((t) => ({ ...t, pagina: p })))
    const porLinha = []
    for (const t of trechos.sort((a, b) => a.y - b.y || a.x - b.x)) {
      const l = porLinha.find((x) => Math.abs(x.y - t.y) < 0.006)
      if (l) l.partes.push(t)
      else porLinha.push({ y: t.y, partes: [t] })
    }
    for (const l of porLinha.sort((a, b) => a.y - b.y)) {
      linhas.push(
        l.partes
          .sort((a, b) => a.x - b.x)
          .map((t) => t.texto)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )
    }
  }
  return { linhas: linhas.filter(Boolean), paginas: pdf.numPages, trechos: porPagina }
}
