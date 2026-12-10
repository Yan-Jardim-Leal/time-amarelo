import { useEffect, useState, useSyncExternalStore } from 'react'
import { apagarArquivo, gravarArquivo, lerArquivo } from './db'
import { abrirPDF, textoDaPagina } from './pdf-leitura'

/*
 * Plantas baixas por andar. A imagem fica no IndexedDB (pode ter alguns MB) e o resto
 * (nome do arquivo, tamanho) no localStorage. Sem planta enviada, o andar usa uma planta
 * de exemplo desenhada aqui, para a demonstração funcionar de cara.
 */

const KEY = 'sa:plantas-v1'
const ouvintes = new Set()

/* ---------- Metadados ---------- */

let meta = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
})()

function publicar(novo) {
  meta = novo
  try {
    localStorage.setItem(KEY, JSON.stringify(meta))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

export function usePlantasMeta() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => meta,
  )
}

/* ---------- Envio: PDF (1ª página) ou imagem ---------- */

async function pdfParaImagem(arquivo) {
  const pdf = await abrirPDF(arquivo)
  const pagina = await pdf.getPage(1)
  const base = pagina.getViewport({ scale: 1 })
  // ~2400 px no lado maior: nítido para dar zoom sem pesar demais
  const escala = Math.min(4, 2400 / Math.max(base.width, base.height))
  const vp = pagina.getViewport({ scale: escala })
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(vp.width)
  canvas.height = Math.round(vp.height)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await pagina.render({ canvasContext: ctx, viewport: vp, canvas }).promise
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.88))
  // Códigos escritos na prancha (EX-014, HD-03...) e onde estão, para posicionar os equipamentos
  const marcadores = []
  for (const t of await textoDaPagina(pagina)) {
    for (const m of t.texto.toUpperCase().matchAll(CODIGO)) {
      // centro aproximado do trecho onde o código aparece
      const frac = t.texto.length ? (m.index + m[0].length / 2) / t.texto.length : 0.5
      marcadores.push({ codigo: m[0], x: t.x + t.largura * frac, y: t.y - t.altura / 2 })
    }
  }
  return { blob, largura: canvas.width, altura: canvas.height, paginas: pdf.numPages, marcadores }
}

function medirImagem(blob) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      ok({ largura: img.naturalWidth, altura: img.naturalHeight })
      URL.revokeObjectURL(url)
    }
    img.onerror = () => erro(new Error('Imagem inválida'))
    img.src = url
  })
}

// Código de equipamento: letras, hífen e números (EX-014, HD-03, IN-PCF-B)
export const CODIGO = /\b[A-Z]{1,4}(?:-[A-Z0-9]{1,5}){1,2}\b/g

/**
 * Guarda a planta de um andar. Do PDF usa a 1ª página e devolve os códigos de
 * equipamento encontrados no desenho, com a posição de cada um.
 */
export async function enviarPlanta(andar, arquivo) {
  const ehPdf = arquivo.type === 'application/pdf' || /\.pdf$/i.test(arquivo.name)
  let blob = arquivo
  let dim
  let paginas = 1
  let marcadores = []
  if (ehPdf) {
    const r = await pdfParaImagem(arquivo)
    blob = r.blob
    dim = { largura: r.largura, altura: r.altura }
    paginas = r.paginas
    marcadores = r.marcadores
  } else {
    dim = await medirImagem(arquivo)
  }
  await gravarArquivo(`planta:${andar}`, blob)
  publicar({ ...meta, [andar]: { nome: arquivo.name, ...dim, atualizadoEm: new Date().toISOString(), versao: Date.now() } })
  return { paginas, marcadores }
}

export async function removerPlanta(andar) {
  await apagarArquivo(`planta:${andar}`)
  const { [andar]: _fora, ...resto } = meta
  publicar(resto)
}

/** URL da imagem da planta do andar (enviada ou de exemplo) e suas dimensões. */
export function usePlanta(andar) {
  const m = meta[andar]
  const [estado, setEstado] = useState({ url: null, chave: null })
  const chave = m ? `${andar}:${m.versao}` : null

  useEffect(() => {
    if (!chave) return
    let url
    let vivo = true
    lerArquivo(`planta:${andar}`)
      .then((blob) => {
        if (!vivo || !blob) return
        url = URL.createObjectURL(blob)
        setEstado({ url, chave })
      })
      .catch(() => {})
    return () => {
      vivo = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [andar, chave])

  if (m) {
    return { url: estado.chave === chave ? estado.url : null, largura: m.largura, altura: m.altura, origem: 'enviada', nome: m.nome }
  }
  const ex = EXEMPLOS[andar]
  if (ex) return { url: ex.url, largura: 1000, altura: 625, origem: 'exemplo', nome: 'Planta de exemplo' }
  return { url: null, origem: 'nenhuma' }
}

/* ---------- Plantas de exemplo (SVG) ---------- */

function plantaSVG(salas, externos = []) {
  const sala = ([x, y, w, h, nome]) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fafaf7" stroke="#1f1d1a" stroke-width="6"/>` +
    `<text x="${x + 16}" y="${y + 34}" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="700" fill="#36332e">${nome}</text>`
  const fora = ([x, y, w, h, nome]) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ecede8" stroke="#8a877f" stroke-width="3" stroke-dasharray="14 10"/>` +
    `<text x="${x + 16}" y="${y + 34}" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="700" fill="#66635b">${nome}</text>`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 625" width="1000" height="625">` +
    `<defs><pattern id="g" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#e2e3dd" stroke-width="1"/></pattern></defs>` +
    `<rect width="1000" height="625" fill="url(#g)"/>` +
    externos.map(fora).join('') +
    salas.map(sala).join('') +
    `</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const EXEMPLOS = {
  Térreo: {
    url: plantaSVG(
      [
        [20, 20, 560, 380, 'Galpão 2'],
        [580, 20, 200, 200, 'Almoxarifado'],
        [780, 20, 200, 200, 'Sala de painéis'],
        [580, 220, 200, 180, 'Portaria'],
        [780, 220, 200, 180, 'Casa de bombas'],
      ],
      [[20, 420, 960, 185, 'Pátio de carga']],
    ),
  },
  '1º andar': {
    url: plantaSVG([
      [20, 20, 560, 380, 'Escritórios'],
      [580, 20, 400, 360, 'Sala de servidores'],
      [20, 400, 260, 205, 'Escada A'],
      [280, 400, 420, 205, 'Corredor'],
      [700, 380, 280, 225, 'Escada B'],
    ]),
  },
  '2º andar': {
    url: plantaSVG([
      [20, 20, 260, 260, 'Cozinha'],
      [280, 20, 420, 585, 'Refeitório'],
      [20, 280, 260, 325, 'Depósito'],
      [700, 20, 280, 360, 'Sanitários'],
      [700, 380, 280, 225, 'Escada B'],
    ]),
  },
}

/** Apresentação: instala as plantas extraídas do projeto e tira as dos andares que não existem mais. */
export async function instalarPlantas(pisos) {
  for (const andar of Object.keys(meta)) {
    if (!pisos.some((p) => p.andar === andar)) await apagarArquivo(`planta:${andar}`)
  }
  const novo = {}
  for (const p of pisos) {
    const blob = await (await fetch(p.imagem)).blob()
    await gravarArquivo(`planta:${p.andar}`, blob)
    novo[p.andar] = { nome: `${p.andar}, projeto de SCI`, largura: p.largura, altura: p.altura, atualizadoEm: new Date().toISOString(), versao: Date.now() }
  }
  publicar(novo)
}
