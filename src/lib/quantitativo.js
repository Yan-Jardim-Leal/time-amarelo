import { CODIGO } from './plantas'

/*
 * Extrai equipamentos de um quantitativo em PDF.
 *
 * Cada linha do PDF é analisada:
 *  - com código (EX-014): vira um item com esse código;
 *  - sem código, com um tipo conhecido e uma quantidade ("Extintor PQS 6 kg ... 4 un"):
 *    vira essa quantidade de itens, com códigos gerados na sequência (EX-061, EX-062...);
 *  - só com o nome de um andar ("PAVIMENTO TÉRREO"): passa a valer para as linhas seguintes.
 * Tudo volta para revisão antes de cadastrar.
 */

export const TIPOS = [
  { tipo: 'Extintor', prefixo: 'EX', re: /extint/i },
  { tipo: 'Hidrante', prefixo: 'HD', re: /hidrante|mangotinho/i },
  { tipo: 'Iluminação de emergência', prefixo: 'LE', re: /ilumina[çc][aã]o de emerg|luz de emerg|bloco aut[oô]nomo|lumin[aá]ria de emerg/i },
  { tipo: 'Detector de fumaça', prefixo: 'DF', re: /detector|detec[çc][aã]o pontual/i },
  { tipo: 'Acionador manual', prefixo: 'AM', re: /acionador|botoeira|quebra.?vidro/i },
  { tipo: 'Alarme sonoro', prefixo: 'AS', re: /sirene|alarme sonoro|avisador/i },
  { tipo: 'Sprinkler', prefixo: 'SP', re: /sprinkler|chuveiro autom/i },
  { tipo: 'Porta corta-fogo', prefixo: 'PCF', re: /corta.?fogo/i },
  { tipo: 'Sinalização', prefixo: 'SN', re: /sinaliza[çc][aã]o|placa fotolum/i },
]

const POR_PREFIXO = Object.fromEntries(TIPOS.map((t) => [t.prefixo, t.tipo]))

const ANDAR = /\b(t[ée]rreo|subsolo|(\d{1,2})\s*[ºo°]?\s*(?:andar|pavimento|piso))\b/i

function andarDe(texto) {
  const m = texto.match(ANDAR)
  if (!m) return ''
  if (/t[ée]rreo/i.test(m[1])) return 'Térreo'
  if (/subsolo/i.test(m[1])) return 'Subsolo'
  return `${Number(m[2])}º andar`
}

const QTD = [/\b(\d{1,4})\s*(?:un|und|unid|unidades?|p[çc]s?|pe[çc]as?)\b\.?/i, /\bqtd\.?\s*:?\s*(\d{1,4})\b/i, /\bx\s*(\d{1,4})\b/i, /\s(\d{1,3})\s*$/]

function quantidade(texto) {
  for (const re of QTD) {
    const m = texto.match(re)
    if (m) return { n: Number(m[1]), trecho: m[0] }
  }
  return null
}

function limpar(texto, ...remover) {
  let t = texto
  for (const r of remover) if (r) t = t.replace(r, ' ')
  return t
    .replace(ANDAR, ' ')
    .replace(/[|;]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–,.:]+|[\s\-–,.:]+$/g, '')
    .slice(0, 80)
}

/** Separa "local" quando a linha tem partes divididas por " - " ou ";" e uma delas é um local conhecido. */
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function localDe(texto, locais) {
  const t = semAcento(texto)
  return locais.find((l) => t.includes(semAcento(l))) || ''
}

export function interpretarQuantitativo(linhas, existentes) {
  const usados = new Set(existentes.map((e) => e.id.toUpperCase()))
  const locais = [...new Set(existentes.map((e) => e.local).filter(Boolean))].sort((a, b) => b.length - a.length)
  const itens = []
  let andarAtual = ''
  // Só aceita códigos com prefixo conhecido, para não confundir "NBR-12693" com equipamento
  const prefixos = new Set([...Object.keys(POR_PREFIXO), ...existentes.map((e) => e.id.split('-')[0].toUpperCase())])

  // Segue a numeração e o número de dígitos que já existem (HD-03 → HD-05; EX-014 → EX-053)
  const proximoCodigo = (prefixo) => {
    let n = 1
    let digitos = 3
    for (const id of usados) {
      const m = id.match(new RegExp(`^${prefixo}-(\\d+)$`))
      if (m) {
        n = Math.max(n, Number(m[1]) + 1)
        digitos = m[1].length
      }
    }
    const id = `${prefixo}-${String(n).padStart(digitos, '0')}`
    usados.add(id)
    return id
  }

  for (const linha of linhas) {
    const codigos = [...linha.toUpperCase().matchAll(CODIGO)].map((m) => m[0]).filter((c) => prefixos.has(c.split('-')[0]))
    const tipoDef = TIPOS.find((t) => t.re.test(linha))
    const andar = andarDe(linha)

    // Linha que só diz o andar: vale para as próximas
    if (andar && !codigos.length && !tipoDef) {
      andarAtual = andar
      continue
    }

    if (codigos.length) {
      for (const codigo of codigos) {
        const tipo = tipoDef?.tipo || POR_PREFIXO[codigo.split('-')[0]] || existentes.find((e) => e.id.toUpperCase() === codigo)?.tipo || ''
        if (!tipo || itens.some((x) => x.id === codigo)) continue
        itens.push({
          id: codigo,
          tipo,
          detalhe: limpar(linha, new RegExp(codigo, 'gi')),
          andar: andar || andarAtual,
          local: localDe(linha, locais),
          existe: existentes.some((e) => e.id.toUpperCase() === codigo),
          gerado: false,
          origem: linha,
        })
        usados.add(codigo)
      }
      continue
    }

    const q = tipoDef && quantidade(linha)
    if (q && q.n > 0 && q.n <= 500) {
      const detalhe = limpar(linha, q.trecho)
      for (let i = 0; i < q.n; i++) {
        itens.push({
          id: proximoCodigo(tipoDef.prefixo),
          tipo: tipoDef.tipo,
          detalhe,
          andar: andar || andarAtual,
          local: localDe(linha, locais),
          existe: false,
          gerado: true,
          origem: linha,
        })
      }
    }
  }
  return itens
}

/** Quantidade por tipo, do mais numeroso ao menos. */
export function quantitativoPorTipo(lista) {
  const mapa = {}
  for (const e of lista) mapa[e.tipo] = (mapa[e.tipo] || 0) + 1
  return Object.entries(mapa).sort((a, b) => b[1] - a[1])
}
