import { linhasDoPDF } from './pdf-leitura'
import { equipamentosDoMAP } from './map-equipamentos'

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
  { id: 'emergencia', nome: 'Procedimentos em emergência ou plano de emergência interno', re: /(procedimentos em caso de emerg[êe]ncia|plano de (preven[çc][ãa]o, )?emerg[êe]ncia|\bPEI\b)/i, rs: ['RS7', 'RS8'] },
  { id: 'formacao', nome: 'Ações de sensibilização e formação', re: /a[çc][õo]es de (sensibiliza[çc][ãa]o|forma[çc][ãa]o)/i, rs: ['RS9'] },
  { id: 'simulacros', nome: 'Simulacros', re: /simulacros?|exerc[íi]cios? de (simula[çc][ãa]o|evacua[çc][ãa]o)/i, rs: ['RS10'] },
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
      // Tira os marcadores de lista das fontes de símbolos (aparecem como caracteres privados)
      if (v) return { valor: v, origem: linhas[i].replace(/[\uE000-\uF8FF]/g, '').trim() }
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
    // O nome da entidade como está no documento ("Bombeiros Voluntários de Fátima"), quando a linha é curta
    const escrito = linha
      .replace(tel[1], '')
      .replace(/^[\s\u2022\uF0B7\-–•]+|[\s:.\-–]+$/g, '')
      .trim()
    const nome = escrito && escrito.length <= 60 ? escrito : ent[0]
    if (!lista.some((c) => c.telefone === numero)) lista.push({ nome, telefone: numero, origem: linha.trim() })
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

/** Nome no cabeçalho que se repete nas páginas ("CEF – Centro de Estudos de Fátima | Regulamento Interno"). */
function nomeDoCabecalho(trechos) {
  const contagem = new Map()
  for (const pagina of trechos) {
    const topo = pagina
      .filter((t) => t.y < 0.09)
      .sort((a, b) => a.x - b.x)
      .map((t) => t.texto)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (topo) contagem.set(topo, (contagem.get(topo) || 0) + 1)
  }
  const [texto, n] = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0] || []
  if (!texto || n < Math.max(2, trechos.length / 2)) return null
  const nome = texto.split('|')[0].replace(/\s+/g, ' ').trim()
  return nome.length > 3 && nome.length < 90 ? { valor: nome, origem: `Cabeçalho de ${n} páginas: ${texto}` } : null
}

/** Sem "UT ..." escrito, deduz pela descrição: escola → IV; piscina, ginásio ou pavilhão → IX. */
function utilizacoesDeduzidas(texto) {
  const ut = []
  if (/\b(escola|escolar|ensino|alunos)\b/i.test(texto)) ut.push('IV')
  if (/\b(piscinas?|gin[áa]sio|pavilh[ãa]o desportivo)\b/i.test(texto)) ut.push('IX')
  if (/\b(hospital|lar de idosos|internamento)\b/i.test(texto) && !ut.length) ut.push('V')
  return ut
}

/** Efetivo pela população ("Alunos 1235", "Professores 91", "Funcionários 39"). */
function efetivoPelaPopulacao(linhas) {
  const ini = linhas.findIndex((l) => /popula[çc][ãa]o|efe(?:c)?tivo/i.test(l))
  if (ini < 0) return null
  const partes = []
  for (const l of linhas.slice(ini, ini + 12)) {
    const m = l.match(/^\W*(alunos|professores|docentes|funcion[áa]rios|colaboradores|trabalhadores|utentes|visitantes|p[úu]blico)\s*[:\-–]?\s*(\d[\d.\s]*)$/i)
    if (m) partes.push([m[1], Number(m[2].replace(/[.\s]/g, ''))])
  }
  if (!partes.length) return null
  return { valor: String(partes.reduce((s, [, n]) => s + n, 0)), origem: partes.map(([k, n]) => `${k} ${n}`).join(', ') }
}

/** Pontos de concentração ("A – Parque Oficinas", "B – Parque campos de futebol"). */
function pontosDeConcentracao(linhas) {
  const ini = linhas.findIndex((l) => /pontos? de (concentra[çc][ãa]o|encontro)/i.test(l))
  if (ini < 0) return null
  const pontos = []
  for (const l of linhas.slice(ini, ini + 25)) {
    const m = l.match(/^([A-H]|\d)\s*[–-]\s*([A-ZÀ-Ú][^\d;]{2,50}?)(?:\s{2,}|\s+Todos\b|$)/)
    if (m) pontos.push(`${m[1]}: ${m[2].trim()}`)
  }
  return pontos.length ? { valor: pontos.join('; '), origem: linhas[ini].trim() } : null
}

/** Edifícios e blocos citados ("Edifício escolar 3 pisos", "Ginásio"). */
function edificios(linhas) {
  const lista = []
  // Com uma secção "Descrição das instalações", a lista vem dali; sem ela, do documento todo
  let ini = linhas.findIndex((l) => /descri[çc][ãa]o das instala[çc][õo]es/i.test(l))
  if (ini < 0) ini = linhas.findIndex((l) => /caracteriza[çc][ãa]o (do|dos) (espa[çc]o|edif[íi]cio)/i.test(l))
  const fonte = ini >= 0 ? linhas.slice(ini + 1, ini + 30) : linhas
  for (const l of fonte) {
    const m = l.match(/^\W*((?:edif[íi]cio|bloco|pavilh[ãa]o|gin[áa]sio|audit[óo]rio|piscinas?)\b[^:,;]{0,45}?)(?:\s+(\d)\s*pisos?)?$/i)
    if (!m || l.length > 60) continue
    const nome = m[1].trim()
    if (!lista.some((e) => e.nome.toLowerCase() === nome.toLowerCase())) lista.push({ nome, pisos: m[2] ? Number(m[2]) : null })
  }
  return lista.slice(0, 12)
}

/** Lê o MAP e devolve os dados encontrados (com a linha de origem de cada um). */
export async function lerMAP(arquivo) {
  return analisarMAP(await linhasDoPDF(arquivo), arquivo.name)
}

/** A leitura em si, separada da abertura do PDF (dá para testar com o texto já extraído). */
export function analisarMAP({ linhas, paginas, trechos }, nomeArquivo) {
  const texto = linhas.join('\n')
  const utExplicitas = utilizacoesTipo(texto)
  const utDeduzidas = utExplicitas.length ? [] : utilizacoesDeduzidas(texto)
  const c = (re, limpar) => campo(linhas, re, limpar)

  const dados = {
    arquivo: nomeArquivo,
    paginas,
    estabelecimento:
      c(new RegExp(`(?:nome do (?:estabelecimento|edif[íi]cio)|designa[çc][ãa]o(?: do edif[íi]cio)?|(?<!tipo de )estabelecimento)${SEP}(.*)`, 'i'), ate) ||
      nomeDoCabecalho(trechos),
    tipoEstabelecimento: c(/tipo de estabelecimento\s*[:\-–]\s*(.*)/i, ate),
    horario: c(/hor[áa]rio(?: de funcionamento)?\s*[:\-–]\s*(.*)/i, ate),
    entidade: c(new RegExp(`(?:entidade (?:exploradora|respons[áa]vel)|propriet[áa]rio|explorador)${SEP}(.*)`, 'i'), ate),
    morada: c(new RegExp(`(?:morada|endere[çc]o|localiza[çc][ãa]o)${SEP}(.*)`, 'i'), (v) => v.replace(/\s{2,}.*/, '').trim()),
    nif: c(/\b(?:NIF|NIPC|CNPJ)\s*[:\-–]?\s*([\d./\- ]{9,20}\d)/i),
    responsavel: c(new RegExp(`respons[áa]vel de seguran[çc]a(?:\\s*\\(RS\\))?${SEP}(.*)`, 'i'), ate),
    delegado: c(new RegExp(`delegado de seguran[çc]a(?:\\s*\\(DS\\))?${SEP}(.*)`, 'i'), ate),
    pontoEncontro: c(new RegExp(`ponto de encontro${SEP}(.*)`, 'i'), ate) || pontosDeConcentracao(linhas),
    efetivo: c(/efe(?:c)?tivo(?:\s+total|\s+m[áa]ximo)?\s*(?:[:\-–]|de|é)?\s*(\d[\d.\s]*\d|\d)\s*(?:pessoas|ocupantes)?/i, (v) => v.replace(/[.\s]/g, '')),
    area: c(/[áa]rea (?:bruta|total)(?: de constru[çc][ãa]o)?\s*[:\-–]?\s*([\d.,]+)\s*m/i),
    pisos: c(/(\d+)\s*pisos?\b/i),
    data: c(/(?:data|edi[çc][ãa]o|revis[ãa]o)\s*[:\-–]\s*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|[a-zç]+\s+de\s+\d{4})/i),
    categoria: categoriaDeRisco(texto),
    utilizacoes: utExplicitas.length ? utExplicitas : utDeduzidas,
    utilizacoesOrigem: utDeduzidas.length ? 'Deduzida pela descrição do estabelecimento (escola, piscinas, ginásio). Confira.' : '',
    edificios: edificios(linhas),
    equipamentos: equipamentosDoMAP(trechos),
    simulacros: periodicidadeSimulacros(texto),
    medidas: MEDIDAS.filter((m) => m.re.test(texto)).map((m) => m.id),
    contactos: contactos(linhas),
    equipa: equipa(linhas),
  }
  dados.efetivo ||= efetivoPelaPopulacao(linhas)
  const achados = ['estabelecimento', 'tipoEstabelecimento', 'horario', 'entidade', 'morada', 'nif', 'responsavel', 'delegado', 'pontoEncontro', 'efetivo', 'pisos', 'categoria', 'simulacros'].filter(
    (k) => dados[k],
  ).length
  dados.resumo = {
    campos: achados + (dados.utilizacoes.length ? 1 : 0),
    contactos: dados.contactos.length,
    equipa: dados.equipa.length,
    medidas: dados.medidas.length,
    equipamentos: dados.equipamentos.filter((g) => g.categoria === 'equipamento').reduce((n, g) => n + g.quantidade, 0),
    sistemas: dados.equipamentos.filter((g) => g.categoria === 'instalacao').length,
    vazio: linhas.length < 3,
  }
  return dados
}
