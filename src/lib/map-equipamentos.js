/*
 * Sistemas e equipamentos descritos no MAP ou no plano de emergência.
 *
 * Duas fontes no PDF:
 *  1. As tabelas "Equipamento técnico | Localização" de cada edifício. São lidas pela posição
 *     das colunas (a célula da localização fica centrada na vertical e as linhas se misturam
 *     com as do rótulo). Cada linha da tabela vira um sistema: quadros elétricos, gás, água,
 *     bocas-de-incêndio, extintores (com as quantidades por local, quando o texto diz).
 *  2. Os sistemas citados no texto, que valem para o estabelecimento todo: iluminação de
 *     emergência, sinalização, carretéis armados, sinal de alarme e SADI.
 *
 * O resultado é uma lista para a pessoa conferir; nada entra no cadastro sem confirmação.
 */

const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, 'três': 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12 }
const numero = (t) => (/^\d+$/.test(t) ? Number(t) : NUMEROS[t.toLowerCase()] || 0)
const NUM = String.raw`(\d+|um|uma|dois|duas|tr[êe]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)`

// Sistemas reconhecidos nas tabelas. `tipo` liga às operações do catálogo (src/data/operacoes.js).
export const SISTEMAS = {
  eletrica: { nome: 'Quadros elétricos', tipo: 'Elétrica', categoria: 'instalacao', sigla: 'QE', re: /quadros? el[ée]tric|\bQG\b|quadro geral/i },
  gas: { nome: 'Gás natural: corte geral', tipo: 'Gás', categoria: 'instalacao', sigla: 'GAS', re: /\bg[áa]s\b/i },
  agua: { nome: 'Água: entrada geral e válvulas', tipo: 'Água', categoria: 'instalacao', sigla: 'AGUA', re: /[áa]gua\b|entrada geral/i },
  bocas: { nome: 'Boca-de-incêndio', tipo: 'Boca-de-incêndio', categoria: 'equipamento', sigla: 'BI', re: /boca[s]?[- ]de[- ]inc[êe]ndio|hidrantes? exterior|marcos? de [áa]gua/i },
  extintores: { nome: 'Extintor', tipo: 'Extintor', categoria: 'equipamento', sigla: 'EX', re: /extintor/i },
  carreteis: { nome: 'Carretéis armados (RIA)', tipo: 'Hidrante', categoria: 'instalacao', sigla: 'RIA', re: /carret[ée]is|rede de inc[êe]ndio armada|\(RIA\)/i },
  sadi: { nome: 'SADI: central e detectores', tipo: 'Detecção e alarme', categoria: 'instalacao', sigla: 'SADI', re: /\bSADI\b|dete[çc][ãa]o autom[áa]tica|central de (dete[çc][ãa]o|inc[êe]ndio)/i },
}

const SISTEMAS_GERAIS = {
  iluminacao: { nome: 'Iluminação de emergência', tipo: 'Iluminação de emergência', categoria: 'instalacao', sigla: 'ILE', re: /ilumina[çc][ãa]o de emerg[êe]ncia/i },
  sinalizacao: { nome: 'Sinalização de segurança', tipo: 'Sinalização', categoria: 'instalacao', sigla: 'SIN', re: /^(sinaliza[çc][ãa]o|sinal[ée]tica)\b/i },
  carreteis: SISTEMAS.carreteis,
  alarme: { nome: 'Sinal de alarme', tipo: 'Alarme', categoria: 'instalacao', sigla: 'ALM', re: /toques? de campainha|sinal sonoro de alarme|sirene de alarme/i },
  sadi: SISTEMAS.sadi,
}

const EDIFICIO = /^(edif[íi]cio|bloco|pavilh[ãa]o|gin[áa]sio|audit[óo]rio|piscinas?|oficinas?|armaz[ée]m|nave|torre|ala)\b/i
const BULLET = /^[\s•●▪‣⁃∙·✓✔➢\-–>]+/

// Linhas da mesma célula: continuação (minúscula) segue com espaço; outra localização, com ";"
const juntar = (linhas) => linhas.reduce((acc, l) => (!acc ? l : /^[a-zà-ú(]/.test(l) ? `${acc} ${l}` : `${acc}; ${l}`), '')

const limpar = (t) => t.replace(BULLET, '').replace(/\s+/g, ' ').trim()

/** Junta os trechos de uma página em linhas (com y e x da primeira parte). */
function linhasDaPagina(trechos) {
  const linhas = []
  for (const t of [...trechos].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const l = linhas.find((x) => Math.abs(x.y - t.y) < 0.006)
    if (l) l.partes.push(t)
    else linhas.push({ y: t.y, partes: [t] })
  }
  return linhas
    .map((l) => {
      const partes = l.partes.sort((a, b) => a.x - b.x)
      return { y: l.y, x: partes[0].x, pagina: partes[0].pagina, partes, texto: limpar(partes.map((p) => p.texto).join(' ')) }
    })
    .sort((a, b) => a.y - b.y)
}

// Nome do edifício sem o número de pisos ("Edifício escolar 3 pisos" → "Edifício escolar")
const nomeEdificio = (t) =>
  t
    .replace(/\s+\d+\s*pisos?$/i, '')
    .replace(/\s*[:\-–].*$/, '')
    .trim()

const ehTitulo = (l) => EDIFICIO.test(l.texto) && l.texto.length < 70 && !/^[\s•]/.test(l.partes[0].texto) && !/n[úu]mero total/i.test(l.texto)

/* ---------- 1. Tabelas "Equipamento técnico | Localização" ---------- */

function tabelas(paginas) {
  const achadas = []
  let edificio = ''
  for (const trechos of paginas) {
    const linhas = linhasDaPagina(trechos)
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i]
      if (ehTitulo(l) && !/,/.test(l.texto)) edificio = nomeEdificio(l.texto)
      const cab = l.partes.find((p) => /^equipamento t[ée]cnico$/i.test(p.texto.trim()))
      if (!cab || !l.partes.some((p) => /localiza[çc][ãa]o/i.test(p.texto))) continue

      // Corpo da tabela: até o próximo título, a próxima tabela ou o rodapé
      const corpo = []
      for (let j = i + 1; j < linhas.length; j++) {
        const x = linhas[j]
        if (x.y > 0.93 || ehTitulo(x) || /^equipamento t[ée]cnico/i.test(x.texto) || /^\d+(\.\d+)*\.?\s+[A-ZÁÉÍÓÚ]/.test(x.texto)) break
        corpo.push(x)
      }
      if (!corpo.length) continue

      // A coluna da localização começa depois do maior salto entre os inícios dos trechos
      const xs = [...new Set(corpo.flatMap((x) => x.partes.map((p) => Math.round(p.x * 1000) / 1000)))].sort((a, b) => a - b)
      let corte = 0.5
      let salto = 0
      for (let k = 1; k < xs.length; k++)
        if (xs[k] - xs[k - 1] > salto) {
          salto = xs[k] - xs[k - 1]
          corte = (xs[k] + xs[k - 1]) / 2
        }

      const rotulos = []
      const locais = []
      for (const x of corpo) {
        const esq = limpar(x.partes.filter((p) => p.x < corte).map((p) => p.texto).join(' '))
        const dir = limpar(x.partes.filter((p) => p.x >= corte).map((p) => p.texto).join(' '))
        if (esq) rotulos.push({ y: x.y, texto: esq })
        if (dir) locais.push({ y: x.y, texto: dir })
      }

      // Linhas da tabela: um rótulo de sistema novo abre uma linha; os seguintes ("Válvula de corte", "contador") seguem nela
      const linhasTab = []
      for (const r of rotulos) {
        const chave = Object.keys(SISTEMAS).find((k) => SISTEMAS[k].re.test(r.texto))
        const atual = linhasTab.at(-1)
        if (chave && (!atual || atual.chave !== chave)) linhasTab.push({ chave, rotulos: [r], locais: [] })
        else if (atual) atual.rotulos.push(r)
      }
      if (!linhasTab.length) continue

      // Cada localização vai para a linha cujos rótulos estão mais perto (a célula é centrada)
      for (const loc of locais) {
        let melhor = linhasTab[0]
        let dist = Infinity
        for (const lt of linhasTab) {
          const ys = lt.rotulos.map((r) => r.y)
          const d = loc.y < Math.min(...ys) ? Math.min(...ys) - loc.y : loc.y > Math.max(...ys) ? loc.y - Math.max(...ys) : 0
          if (d < dist) {
            dist = d
            melhor = lt
          }
        }
        melhor.locais.push(loc)
      }

      for (const lt of linhasTab) {
        achadas.push({
          edificio: edificio || 'Edifício principal',
          chave: lt.chave,
          rotulo: lt.rotulos.map((r) => r.texto.replace(/[:;,]\s*$/, '')).join(', '),
          localizacao: juntar(lt.locais.sort((a, b) => a.y - b.y).map((x) => x.texto)),
          pagina: l.pagina,
        })
      }
    }
  }
  return achadas
}

/** "no total de 5, dois na cave e 3 no rés-do-chão" → { total: 5, locais: [{local:'Cave', n:2}, ...] } */
export function quantidades(texto) {
  const total = Number(texto.match(/total de\s+(\d+)/i)?.[1] || 0)
  const locais = []
  const re = new RegExp(`(?:^|[\\s,;])${NUM}\\s+(?:extintores?\\s+)?(?:na|no|nas|nos|em)\\s+(.+?)(?=\\s*[,;.]|\\s+e\\s+${NUM}\\b|\\s+${NUM}\\s+(?:na|no|nas|nos|em)\\b|$)`, 'gi')
  for (const m of texto.matchAll(re)) {
    const n = numero(m[1])
    const local = m[2].trim().replace(/^(?:o|a|os|as)\s+/i, '')
    if (n && local && !/^total/i.test(local)) locais.push({ local: local[0].toUpperCase() + local.slice(1), n })
  }
  const soma = locais.reduce((s, x) => s + x.n, 0)
  if (total && soma !== total) {
    // A distribuição não fecha com o total: fica o total, no local descrito antes de "no total"
    const onde = texto.split(/\s+no total/i)[0].trim()
    return { total, locais: [{ local: onde || 'Vários locais', n: total }] }
  }
  return { total: soma || total, locais }
}

/* ---------- 2. Sistemas citados no texto ---------- */

// Os itens logo abaixo do título, na mesma coluna ("Corredores", "Por cima das portas de evacuação")
function abaixoNaColuna(trechos, alvo) {
  const lista = trechos
    .filter((t) => t !== alvo && t.y > alvo.y + 0.004 && t.y < alvo.y + 0.07 && Math.abs(t.x - alvo.x) < 0.08)
    .sort((a, b) => a.y - b.y)
  const out = []
  let yAnt = alvo.y
  for (const t of lista) {
    const texto = limpar(t.texto)
    if (!texto) continue
    if (t.y - yAnt > 0.03) break
    // Outro sistema ou um título encerra a lista
    if (Object.values(SISTEMAS_GERAIS).some((s) => s.re.test(texto)) || /^\d+(\.\d+)*\.?\s/.test(texto) || /:$/.test(texto)) break
    out.push(texto)
    yAnt = t.y
  }
  return out
}

function sistemasDoTexto(paginas) {
  const achados = []
  for (const trechos of paginas) {
    for (const t of trechos) {
      const texto = limpar(t.texto)
      for (const [chave, s] of Object.entries(SISTEMAS_GERAIS)) {
        if (!s.re.test(texto) || achados.some((a) => a.chave === chave)) continue
        // Ignora menções soltas em frases longas (ex.: normas de evacuação), a não ser do alarme
        if (texto.length > 90 && chave !== 'carreteis') continue
        // Os carretéis vêm no meio da frase dos meios de combate: a própria frase basta
        const abaixo = chave === 'carreteis' ? [] : abaixoNaColuna(trechos, t)
        achados.push({ edificio: '', chave, rotulo: texto, localizacao: abaixo.join('; '), pagina: t.pagina })
      }
    }
  }
  return achados
}

/* ---------- Lista para revisão ---------- */

function sigla(nome) {
  const partes = nome
    .replace(/[.ºª°/]/g, ' ')
    .split(/\s+/)
    .filter((p) => p && !/^(de|do|da|dos|das|e|o|a)$/i.test(p))
  const s = partes
    .slice(0, 3)
    .map((p) => (/^\d+$/.test(p) ? p : p[0].toUpperCase()))
    .join('')
  return s.slice(0, 4)
}

const frase = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '')

/**
 * Lê os sistemas e equipamentos do PDF já extraído. Cada item da lista é um grupo para revisão:
 * { chave, edificio, sistema, nome, tipo, categoria, quantidade, locais: [{ local, n }], detalhe, origem, incluir }
 */
export function equipamentosDoMAP(paginas) {
  const daTabela = tabelas(paginas)
  const gerais = sistemasDoTexto(paginas).filter((g) => !daTabela.some((t) => t.chave === g.chave))
  const lista = []
  for (const a of [...daTabela, ...gerais]) {
    const s = SISTEMAS[a.chave] || SISTEMAS_GERAIS[a.chave]
    const edificio = a.edificio || 'Todos os edifícios'
    let quantidade = 1
    let locais = [{ local: frase(a.localizacao) || 'A definir', n: 1 }]
    let detalhe = a.rotulo
    if (a.chave === 'extintores') {
      const q = quantidades(a.localizacao)
      if (q.total) {
        quantidade = q.total
        locais = q.locais
      }
      const extra = a.localizacao.match(/(cada [^.]*?extintores?[^.]*)/i)?.[1]
      detalhe = extra ? frase(extra) : ''
    } else if (a.chave === 'eletrica') {
      const n = [...a.localizacao.matchAll(new RegExp(`${NUM}\\s+quadros?`, 'gi'))].reduce((s2, m) => s2 + numero(m[1]), 0)
      detalhe = `${n ? `${n} quadros elétricos e ` : ''}quadro geral (QG). ${frase(a.localizacao)}`.trim()
      locais = [{ local: a.localizacao.length > 60 ? 'Vários locais (ver descrição)' : frase(a.localizacao) || 'A definir', n: 1 }]
    } else if (a.chave === 'carreteis') {
      detalhe = 'Carretéis interiores armados (rede de incêndio armada)'
      locais = [{ local: 'Interior dos edifícios', n: 1 }]
    } else if (a.chave === 'bocas') {
      detalhe = /exterior/i.test(a.rotulo) ? 'Bocas-de-incêndio exteriores' : 'Bocas-de-incêndio'
    } else if (a.localizacao) {
      detalhe = `${a.rotulo.replace(/:$/, '')}: ${a.localizacao}`
    }
    lista.push({
      chave: `${a.chave}|${edificio}`,
      sistema: a.chave,
      edificio,
      sigla: sigla(a.edificio || ''),
      nome: s.nome,
      tipo: s.tipo,
      categoria: s.categoria,
      prefixo: s.sigla,
      quantidade,
      locais,
      detalhe: frase(detalhe).slice(0, 320),
      origem: `pág. ${a.pagina}: ${a.rotulo}${a.localizacao ? `, ${a.localizacao}` : ''}`.slice(0, 200),
      incluir: true,
    })
  }
  return lista
}

/**
 * Transforma os grupos revistos em elementos do cadastro, com códigos que não colidem
 * com os existentes. Extintores e bocas-de-incêndio viram um item por unidade.
 */
export function elementosDoMAP(grupos, { existentes = [], ultimaManutencao = '' } = {}) {
  const usados = new Set(existentes.map((e) => e.id.toUpperCase()))
  const codigo = (base) => {
    let c = base
    for (let n = 2; usados.has(c.toUpperCase()); n++) c = `${base}-${n}`
    usados.add(c.toUpperCase())
    return c
  }
  const out = []
  for (const g of grupos.filter((x) => x.incluir)) {
    const base = {
      categoria: g.categoria,
      tipo: g.tipo,
      andar: g.edificio,
      posicao: '',
      responsaveis: [],
      alertas: null,
      planta: null,
      ultimaInspecao: ultimaManutencao,
      periodicidade: 12,
    }
    if (g.categoria === 'equipamento') {
      let k = 0
      // Locais com quantidade; o que faltar para o total fica em "A definir"
      const locais = [...g.locais]
      const soma = locais.reduce((s, x) => s + x.n, 0)
      if (soma < g.quantidade) locais.push({ local: 'A definir', n: g.quantidade - soma })
      for (const { local, n } of locais) {
        for (let i = 0; i < n && k < g.quantidade; i++) {
          k++
          out.push({
            ...base,
            id: codigo(`${g.prefixo}-${g.sigla ? `${g.sigla}-` : ''}${String(k).padStart(2, '0')}`),
            detalhe: g.detalhe,
            local,
          })
        }
      }
    } else {
      out.push({ ...base, id: codigo(`IN-${g.prefixo}${g.sigla ? `-${g.sigla}` : ''}`), detalhe: g.detalhe, local: g.locais[0]?.local || 'A definir' })
    }
  }
  return out
}
