import { linhasDoPDF } from './pdf-leitura'

/*
 * Leitura do MAP (Medidas de Autoproteção) em PDF.
 *
 * O texto é extraído com o pdf.js (Mozilla) e lido por padrões comuns nos MAP de SCIE:
 * "Responsável de Segurança: ...", "Utilização-tipo III", "2.ª categoria de risco",
 * telefones de emergência, equipa de segurança e as medidas previstas.
 * Cada campo guarda a linha de onde veio, para a pessoa conferir antes de salvar.
 * PDFs escaneados (só imagem) não têm texto e voltam vazios.
 */

export const UTILIZACOES = {
  I: 'Habitacionais',
  II: 'Estacionamentos',
  III: 'Administrativos',
  IV: 'Escolares',
  V: 'Hospitalares e lares de idosos',
  VI: 'Espetáculos e reuniões públicas',
  VII: 'Hoteleiros e restauração',
  VIII: 'Comerciais e gares de transportes',
  IX: 'Desportivos e de lazer',
  X: 'Museus e galerias de arte',
  XI: 'Bibliotecas e arquivos',
  XII: 'Industriais, oficinas e armazéns',
}

// Medidas de autoproteção e os registros (RS) ligados a cada uma
export const MEDIDAS = [
  { id: 'registos', nome: 'Registos de segurança', re: /regist[oa]s? de seguran[çc]a/i, rs: ['RS1', 'RS2', 'RS3', 'RS4', 'RS5', 'RS6', 'RS7', 'RS8'] },
  { id: 'prevencao', nome: 'Procedimentos ou plano de prevenção', re: /(procedimentos|plano) de preven[çc][ãa]o/i, rs: [] },
  { id: 'emergencia', nome: 'Procedimentos em emergência ou plano de emergência interno', re: /(procedimentos em caso de emerg[êe]ncia|plano de emerg[êe]ncia interno|\bPEI\b)/i, rs: ['RS7', 'RS8'] },
  { id: 'formacao', nome: 'Ações de sensibilização e formação', re: /a[çc][õo]es de (sensibiliza[çc][ãa]o|forma[çc][ãa]o)/i, rs: ['RS9'] },
  { id: 'simulacros', nome: 'Simulacros', re: /simulacros?/i, rs: ['RS10'] },
]

const SEP = String.raw`\s*(?:[:\-–—]|\.{2,})\s*`

/** Primeira linha que casa com o padrão; devolve o grupo 1 limpo e a linha de origem. */
function campo(linhas, padrao, limpar = (v) => v) {
  for (let i = 0; i < linhas.length; i++) {
    const m = linhas[i].match(padrao)
    if (m) {
      let v = (m[1] ?? '').trim()
      // Rótulo numa linha e valor na seguinte
      if (!v && linhas[i + 1]) v = linhas[i + 1].trim()
      v = limpar(v)
      if (v) return { valor: v, origem: linhas[i].trim() }
    }
  }
  return null
}

// Corta o que vem depois de espaços largos e a pontuação final (mantém abreviaturas como "S.A.")
const ate = (v) => v.replace(/\s{2,}.*/, '').replace(/[;,]$|(?<![A-Z])\.$/, '').trim()

function categoriaDeRisco(texto) {
  const m =
    texto.match(/(\d)\s*\.?\s*[ªa]?\s*categoria\s+de\s+risco/i) ||
    texto.match(/categoria\s+de\s+risco\s*(?:[:\-–]|é|e)?\s*(?:a\s+)?(\d)/i)
  return m ? { valor: `${m[1]}.ª`, origem: m[0] } : null
}

function utilizacoesTipo(texto) {
  const achadas = new Set()
  for (const m of texto.matchAll(/(?:\bUT|utiliza[çc][ãa]o[\s-]+tipo)\s*([IVX]{1,4})\b/gi)) {
    const r = m[1].toUpperCase()
    if (UTILIZACOES[r]) achadas.add(r)
  }
  return [...achadas]
}

function periodicidadeSimulacros(texto) {
  const m = texto.match(/simulacros?[^.\n]{0,90}?(anual(?:mente)?|semestral(?:mente)?|bienal(?:mente)?|trimestral(?:mente)?|de\s+(\d)\s+em\s+\d\s+anos|(\d+)\s*(?:vezes\s+)?(?:por|em\s+cada)\s+ano|de\s+dois\s+em\s+dois\s+anos)/i)
  if (!m) return null
  const t = m[1].toLowerCase()
  let meses = 12
  if (t.startsWith('semestral')) meses = 6
  else if (t.startsWith('trimestral')) meses = 3
  else if (t.startsWith('bienal') || t.includes('dois em dois')) meses = 24
  else if (m[3]) meses = Math.round(12 / Number(m[3]))
  else if (m[2]) meses = Number(m[2]) * 12
  return { valor: meses, texto: m[1], origem: m[0] }
}

const TELEFONE = /(\+?\d[\d\s]{1,3}(?:\d[\d\s]{5,12})\d|\b112\b)/

const ENTIDADES = [
  ['Número de emergência', /\b112\b|emerg[êe]ncia europe/i],
  ['Bombeiros', /bombeiros/i],
  ['PSP', /\bPSP\b|pol[íi]cia de seguran[çc]a/i],
  ['GNR', /\bGNR\b|guarda nacional/i],
  ['INEM', /\bINEM\b/i],
  ['Proteção Civil', /prote[çc][ãa]o civil|\bSMPC\b|\bANEPC\b/i],
  ['Centro de saúde / hospital', /centro de sa[úu]de|hospital/i],
  ['Eletricidade', /\bEDP\b|eletricidade|electricidade/i],
  ['Gás', /\bg[áa]s\b/i],
  ['Água', /[áa]guas? |servi[çc]os municipalizados/i],
  ['SNS 24', /SNS\s*24|sa[úu]de 24/i],
]

function contactos(linhas) {
  const lista = []
  for (const linha of linhas) {
    const tel = linha.match(TELEFONE)
    if (!tel) continue
    const ent = ENTIDADES.find(([, re]) => re.test(linha))
    if (!ent) continue
    const numero = tel[1].replace(/\s+/g, ' ').trim()
    if (!lista.some((c) => c.telefone === numero)) lista.push({ nome: ent[0], telefone: numero, origem: linha.trim() })
  }
  return lista
}

const FUNCOES = [
  ['Responsável de segurança', /respons[áa]vel de seguran[çc]a/i],
  ['Delegado de segurança', /delegado de seguran[çc]a/i],
  ['Chefe de equipa', /chefe d[ae] equipa/i],
  ['Alarme e alerta', /alarme|alerta/i],
  ['1.ª intervenção', /(primeira|1\.?\s*[ªa])\s*interven[çc][ãa]o/i],
  ['Evacuação', /evacua[çc][ãa]o/i],
  ['Corte de energia', /corte de energia|cortes t[ée]cnicos/i],
  ['Concentração e controlo', /concentra[çc][ãa]o|ponto de encontro/i],
  ['Informação e vigilância', /informa[çc][ãa]o e vigil[âa]ncia|vigil[âa]ncia/i],
  ['Primeiros socorros', /primeiros socorros/i],
]

/** Equipa: linhas "Função: Nome" dentro da secção da equipa de segurança. */
function equipa(linhas) {
  const ini = linhas.findIndex((l) => /equipa de seguran[çc]a|organiza[çc][ãa]o da seguran[çc]a/i.test(l))
  if (ini < 0) return []
  const lista = []
  for (const linha of linhas.slice(ini, ini + 40)) {
    const m = linha.match(new RegExp(`^(.{3,60}?)${SEP}([A-ZÀ-Ú][\\p{L}.' -]{3,60})$`, 'u'))
    if (!m) continue
    const funcao = FUNCOES.find(([, re]) => re.test(m[1]))
    if (!funcao || /\d/.test(m[2])) continue
    lista.push({ funcao: funcao[0], nome: m[2].trim(), origem: linha.trim() })
  }
  return lista
}

/** Lê o MAP e devolve os dados encontrados (com a linha de origem de cada um). */
export async function lerMAP(arquivo) {
  const { linhas, paginas } = await linhasDoPDF(arquivo)
  const texto = linhas.join('\n')
  const c = (re, limpar) => campo(linhas, re, limpar)

  const dados = {
    arquivo: arquivo.name,
    paginas,
    estabelecimento: c(new RegExp(`(?:nome do (?:estabelecimento|edif[íi]cio)|designa[çc][ãa]o(?: do edif[íi]cio)?|estabelecimento)${SEP}(.*)`, 'i'), ate),
    entidade: c(new RegExp(`(?:entidade (?:exploradora|respons[áa]vel)|propriet[áa]rio|explorador)${SEP}(.*)`, 'i'), ate),
    morada: c(new RegExp(`(?:morada|endere[çc]o|localiza[çc][ãa]o)${SEP}(.*)`, 'i'), (v) => v.replace(/\s{2,}.*/, '').trim()),
    nif: c(/\b(?:NIF|NIPC|CNPJ)\s*[:\-–]?\s*([\d./\- ]{9,20}\d)/i),
    responsavel: c(new RegExp(`respons[áa]vel de seguran[çc]a(?:\\s*\\(RS\\))?${SEP}(.*)`, 'i'), ate),
    delegado: c(new RegExp(`delegado de seguran[çc]a(?:\\s*\\(DS\\))?${SEP}(.*)`, 'i'), ate),
    pontoEncontro: c(new RegExp(`ponto de encontro${SEP}(.*)`, 'i'), ate),
    efetivo: c(/efe(?:c)?tivo(?:\s+total|\s+m[áa]ximo)?\s*(?:[:\-–]|de|é)?\s*(\d[\d.\s]*\d|\d)\s*(?:pessoas|ocupantes)?/i, (v) => v.replace(/[.\s]/g, '')),
    area: c(/[áa]rea (?:bruta|total)(?: de constru[çc][ãa]o)?\s*[:\-–]?\s*([\d.,]+)\s*m/i),
    pisos: c(/(\d+)\s*pisos?\b/i),
    data: c(/(?:data|edi[çc][ãa]o|revis[ãa]o)\s*[:\-–]\s*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|[a-zç]+\s+de\s+\d{4})/i),
    categoria: categoriaDeRisco(texto),
    utilizacoes: utilizacoesTipo(texto),
    simulacros: periodicidadeSimulacros(texto),
    medidas: MEDIDAS.filter((m) => m.re.test(texto)).map((m) => m.id),
    contactos: contactos(linhas),
    equipa: equipa(linhas),
  }
  const achados = ['estabelecimento', 'entidade', 'morada', 'nif', 'responsavel', 'delegado', 'pontoEncontro', 'efetivo', 'categoria', 'simulacros'].filter(
    (k) => dados[k],
  ).length
  dados.resumo = {
    campos: achados + (dados.utilizacoes.length ? 1 : 0),
    contactos: dados.contactos.length,
    equipa: dados.equipa.length,
    medidas: dados.medidas.length,
    vazio: linhas.length < 3,
  }
  return dados
}
