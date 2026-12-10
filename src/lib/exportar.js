import { RS, rotuloRS, MOEDA, termos } from '../data/registros'
import { empresa } from '../data/mock'
import { finalizado } from './registros-store'
import { perfilAtivo } from './perfil'
import { dataBR, dataHoraBR } from './formatar'
import { colunasDe, dataDoRegistro, textoCelula } from './exportar-colunas'
import { identificacao, linhaIdentificacao, mapAtual } from './map-store'
import { UTILIZACOES } from './map'
import { fotoDataURL } from './fotos'
import { arquivoDoAnexo, arquivosDoRegistro, fotosDoRegistro } from './anexos'

/*
 * Exportação dos registros em XLSX ou PDF. Cada RS vira uma tabela: as colunas são os
 * campos do RS e cada registro é uma linha.
 */

export const TODOS_RS = Object.keys(RS)

/* ---------- Filtros ---------- */

export function filtrar(registros, { de, ate, rs, situacao }) {
  return registros.filter((r) => {
    const d = dataDoRegistro(r)
    if (de && d < de) return false
    if (ate && d > ate) return false
    if (rs.length && !rs.includes(r.rs)) return false
    if (situacao === 'pendentes' && finalizado(r)) return false
    if (situacao === 'finalizados' && !finalizado(r)) return false
    return true
  })
}

/** Registros separados por RS, na ordem RS 1 a RS 10, cada grupo do mais antigo ao mais novo. */
export function agrupar(registros) {
  return TODOS_RS.map((rs) => ({
    rs,
    colunas: colunasDe(rs),
    registros: registros.filter((r) => r.rs === rs).sort((a, b) => dataDoRegistro(a).localeCompare(dataDoRegistro(b))),
  })).filter((g) => g.registros.length)
}

export function descreverFiltros({ de, ate, rs, situacao }) {
  const periodo = de || ate ? `${de ? dataBR(de) : 'o início'} a ${ate ? dataBR(ate) : 'hoje'}` : 'Todo o período'
  const tipos = rs.length && rs.length < TODOS_RS.length ? rs.map(rotuloRS).join(', ') : 'Todos os RS'
  const sit = { todos: 'Pendentes e finalizados', pendentes: 'Só pendentes', finalizados: 'Só finalizados' }[situacao]
  return { periodo, tipos, situacao: sit }
}

export function nomeArquivo(filtros, ext) {
  const hoje = new Date().toISOString().slice(0, 10)
  const faixa = filtros.de ? `${filtros.de}_a_${filtros.ate || hoje}` : `ate_${filtros.ate || hoje}`
  return `registros-seguranca_${faixa}.${ext}`
}

/* ---------- XLSX (escrito à mão: é um zip de XMLs) ---------- */

const esc = (s) =>
  String(s)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const letra = (n) => {
  let s = ''
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

// Data AAAA-MM-DD no número de série do Excel
const serial = (iso) => {
  const [a, m, d] = iso.split('-').map(Number)
  return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000
}

// Estilos: 0 normal, 1 cabeçalho, 2 data, 3 moeda, 4 texto com quebra, 5 título, 6 nota
const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;${esc(MOEDA)}&quot; #,##0.00"/></numFmts>
<fonts count="4"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="14"/><name val="Arial"/></font><font><sz val="9"/><color rgb="FF66635B"/><name val="Arial"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFF751F"/></patternFill></fill></fills>
<borders count="2"><border/><border><bottom style="medium"><color rgb="FF1F1D1A"/></bottom></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

function celula(ref, valor, estilo = 0) {
  if (valor === '' || valor == null) return `<c r="${ref}" s="${estilo}"/>`
  if (typeof valor === 'number') return `<c r="${ref}" s="${estilo}"><v>${valor}</v></c>`
  return `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${esc(valor)}</t></is></c>`
}

function planilha({ linhas, larguras, cabecalho = 0, filtro, mesclar = [] }) {
  const cols = larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')
  const rows = linhas
    .map(
      (cels, i) =>
        `<row r="${i + 1}">${cels.map((c, j) => celula(`${letra(j)}${i + 1}`, c.v, c.s)).join('')}</row>`,
    )
    .join('')
  const congelar = cabecalho
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${cabecalho}" topLeftCell="A${cabecalho + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : ''
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${congelar}<cols>${cols}</cols><sheetData>${rows}</sheetData>${filtro ? `<autoFilter ref="${filtro}"/>` : ''}${
    mesclar.length ? `<mergeCells count="${mesclar.length}">${mesclar.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''
  }</worksheet>`
}

// Cada aba começa com o título oficial do grupo e a identificação do relatório
function folhaRS(grupo, filtros) {
  const { colunas, registros } = grupo
  const f = descreverFiltros(filtros)
  const pend = registros.filter((r) => !finalizado(r)).length
  const topo = [
    [{ v: `${rotuloRS(grupo.rs)}. ${RS[grupo.rs].oficial}`, s: 5 }],
    [{ v: `Informação a registrar: ${RS[grupo.rs].resumo}`, s: 6 }],
    [{ v: linhaIdentificacao(), s: 6 }],
    [{ v: `Período: ${f.periodo}. ${registros.length} registros (${registros.length - pend} finalizados, ${pend} pendentes). Emitido em ${dataHoraBR(new Date().toISOString())} por ${perfilAtivo().nome}.`, s: 6 }],
    [],
  ]
  const inicio = topo.length
  const ultima = letra(colunas.length - 1)
  const linhas = [...topo, colunas.map((c) => ({ v: c.titulo, s: 1 }))]
  for (const r of registros) {
    linhas.push(
      colunas.map((c) => {
        const valor = c.valor(r)
        if (c.tipo === 'data' && valor) return { v: serial(String(valor)), s: 2 }
        if (c.tipo === 'moeda' && valor !== '') return { v: Number(valor), s: 3 }
        if (c.tipo === 'numero' && valor !== '') return { v: Number(valor), s: 0 }
        return { v: valor === '' ? '' : String(valor), s: 4 }
      }),
    )
  }
  return planilha({
    linhas,
    larguras: colunas.map((c) => Math.round(12 + c.largura * 10)),
    cabecalho: inicio + 1,
    filtro: `A${inicio + 1}:${ultima}${linhas.length}`,
    mesclar: [1, 2, 3, 4].map((n) => `A${n}:${ultima}${n}`),
  })
}

function folhaResumo(grupos, filtros, total) {
  const f = descreverFiltros(filtros)
  const linhas = [
    [{ v: 'Registros de segurança contra incêndio', s: 5 }],
    [{ v: 'Edifício' }, { v: identificacao().nome }],
    [{ v: 'Período' }, { v: f.periodo }],
    [{ v: 'Registros' }, { v: f.tipos }],
    [{ v: 'Situação' }, { v: f.situacao }],
    [{ v: 'Gerado em' }, { v: `${dataHoraBR(new Date().toISOString())}, por ${perfilAtivo().nome}` }],
    [],
    [
      { v: 'RS', s: 1 },
      { v: 'Registro', s: 1 },
      { v: 'Quantidade', s: 1 },
      { v: 'Pendentes', s: 1 },
      { v: 'Finalizados', s: 1 },
    ],
    ...grupos.map((g) => [
      { v: rotuloRS(g.rs) },
      { v: RS[g.rs].titulo },
      { v: g.registros.length },
      { v: g.registros.filter((r) => !finalizado(r)).length },
      { v: g.registros.filter(finalizado).length },
    ]),
    [{ v: 'Total' }, { v: '' }, { v: total }],
  ]
  return planilha({ linhas, larguras: [16, 44, 12, 12, 12] })
}

function folhaMovimentacoes(registros) {
  const eventos = registros
    .flatMap((r) => (r.eventos || []).map((e) => ({ ...e, codigo: r.codigo, rs: r.rs })))
    .sort((a, b) => a.em.localeCompare(b.em))
  const linhas = [
    ['Data e hora', 'Registro', 'RS', 'Movimentação', 'Quem'].map((v) => ({ v, s: 1 })),
    ...eventos.map((e) => [{ v: dataHoraBR(e.em) }, { v: e.codigo }, { v: rotuloRS(e.rs) }, { v: e.texto, s: 4 }, { v: e.por }]),
  ]
  return planilha({ linhas, larguras: [20, 14, 8, 60, 20], cabecalho: 1, filtro: `A1:E${linhas.length}` })
}

export async function gerarXLSX(registros, filtros, { movimentacoes = false } = {}) {
  const { zipSync, strToU8 } = await import('fflate')
  const grupos = agrupar(registros)
  const folhas = [
    { nome: 'Resumo', xml: folhaResumo(grupos, filtros, registros.length) },
    ...grupos.map((g) => ({ nome: rotuloRS(g.rs), xml: folhaRS(g, filtros) })),
    ...(movimentacoes ? [{ nome: 'Movimentações', xml: folhaMovimentacoes(registros) }] : []),
  ]

  const arquivos = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${folhas
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join('')}</Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${folhas
      .map((f, i) => `<sheet name="${esc(f.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${folhas
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join('')}<Relationship Id="rId${folhas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': ESTILOS,
  }
  folhas.forEach((f, i) => (arquivos[`xl/worksheets/sheet${i + 1}.xml`] = f.xml))

  const zip = zipSync(Object.fromEntries(Object.entries(arquivos).map(([k, v]) => [k, strToU8(v)])), { level: 6 })
  return new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

/* ---------- PDF formal ---------- */

// As fontes padrão do PDF só têm Latin-1
const lat = (texto) =>
  [...String(texto ?? '')]
    .map((c) => {
      if (c.charCodeAt(0) <= 255) return c
      const n = c.normalize('NFKC')
      return n.charCodeAt(0) <= 255 ? n : ''
    })
    .join('')

const AMARELO = [255, 117, 31]
const AMARELO_CLARO = [255, 227, 209]
const GRAFITE = [31, 29, 26]
const CINZA = [102, 99, 91]
const LINHA = [190, 188, 180]

/** Linhas da miniatura de rubrica de cada assinante: imagem (se houver) e legenda. */
function rubricasDe(r) {
  return (r.assinantes || []).map((a) => ({
    imagem: a.assinado?.imagem || '',
    legenda: a.assinado
      ? `${a.nome}, ${a.assinado.modo === 'papel' ? 'no papel' : 'no app'} em ${dataBR(a.assinado.em)}`
      : `${a.nome}, pendente`,
  }))
}

export async function gerarPDF(registros, filtros, { movimentacoes = false } = {}) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' })
  const W = 297
  const H = 210
  const M = 12
  const TOPO = 30 // espaço do cabeçalho de cada página
  const grupos = agrupar(registros)
  const f = descreverFiltros(filtros)
  const emitido = dataHoraBR(new Date().toISOString())
  const autor = perfilAtivo()
  // Dados do MAP importado, quando houver, completam a identificação
  const map = mapAtual()
  const ident = identificacao()

  const tabela = (opcoes) =>
    autoTable(doc, {
      theme: 'grid',
      margin: { left: M, right: M, top: TOPO, bottom: 16 },
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.6, lineColor: LINHA, lineWidth: 0.15, textColor: GRAFITE, valign: 'top' },
      headStyles: { fillColor: AMARELO_CLARO, textColor: GRAFITE, fontStyle: 'bold' },
      ...opcoes,
    })

  const titulo = (texto, y, tam = 12) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(tam)
    doc.setTextColor(...GRAFITE)
    doc.text(lat(texto), M, y)
  }

  const nota = (texto, y, tam = 8.5) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(tam)
    doc.setTextColor(...CINZA)
    doc.text(doc.splitTextToSize(lat(texto), W - 2 * M), M, y)
  }

  /* ---- Folha de rosto ---- */
  titulo('REGISTROS DE SEGURANÇA CONTRA INCÊNDIO', TOPO + 4, 16)
  nota(`Relatório de registros (Art. 201.º). Período abrangido: ${f.periodo}.`, TOPO + 10, 9.5)

  tabela({
    startY: TOPO + 15,
    tableWidth: 150,
    body: [
      ['Estabelecimento', ident.nome],
      ...(ident.razao !== ident.nome ? [['Razão social', ident.razao]] : []),
      ...(ident.documento ? [[ident.documento.split(' ')[0], ident.documento.split(' ').slice(1).join(' ')]] : []),
      ...(ident.endereco ? [['Endereço', ident.endereco]] : []),
      // Com um edifício real (MAP), os dados de exemplo não entram
      ['Responsável de segurança', map?.responsavel || (ident.exemplo ? empresa.responsavel : 'Não indicado no MAP')],
      ...(map?.delegado ? [['Delegado de segurança', map.delegado]] : []),
      ...(map?.utilizacoes?.length ? [['Utilização-tipo', map.utilizacoes.map((u) => `UT ${u} (${UTILIZACOES[u].toLowerCase()})`).join(', ')]] : []),
      ...(map?.categoria ? [['Categoria de risco', `${map.categoria} categoria`]] : []),
      ...(map?.efetivo ? [['Efetivo', `${map.efetivo} pessoas`]] : []),
      ...(ident.exemplo ? [['Licença de utilização', `${empresa.avcb.numero}, válida até ${dataBR(empresa.avcb.validade)}`]] : []),
      ['Período abrangido', f.periodo],
      ['Registros incluídos', `${f.tipos}. ${f.situacao}.`],
      ['Total de registros', String(registros.length)],
      ['Emitido em', `${emitido}, por ${autor.nome} (${autor.papel})`],
    ].map(([k, v]) => [lat(k), lat(v)]),
    columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold', fillColor: [246, 246, 242] } },
  })

  // Validação do relatório pelo responsável, ao lado da identificação
  const vx = M + 160
  const vy = TOPO + 15
  const vw = W - M - vx
  doc.setDrawColor(...GRAFITE)
  doc.setLineWidth(0.3)
  doc.rect(vx, vy, vw, 52)
  doc.setFillColor(...AMARELO_CLARO)
  doc.rect(vx, vy, vw, 7, 'FD')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(...GRAFITE)
  doc.text(lat('Validação do relatório'), vx + 3, vy + 4.8)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.line(vx + 4, vy + 28, vx + vw - 4, vy + 28)
  doc.text(lat(`Responsável de segurança: ${map?.responsavel || (ident.exemplo ? empresa.responsavel : '')}`), vx + 4, vy + 33)
  doc.text('Assinatura', vx + 4, vy + 37)
  doc.text('Data: ____/____/________', vx + 4, vy + 46)

  const yResumo = doc.lastAutoTable.finalY + 8
  titulo('Resumo por grupo de registro', yResumo, 11)
  tabela({
    startY: yResumo + 3,
    head: [['Código', 'Grupo', 'Informação a registar', 'Registros', 'Pendentes', 'Finalizados']],
    body: grupos.map((g) => [
      rotuloRS(g.rs),
      lat(RS[g.rs].oficial),
      lat(RS[g.rs].resumo),
      String(g.registros.length),
      String(g.registros.filter((r) => !finalizado(r)).length),
      String(g.registros.filter(finalizado).length),
    ]),
    columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold' }, 1: { cellWidth: 96 }, 3: { cellWidth: 20, halign: 'center' }, 4: { cellWidth: 20, halign: 'center' }, 5: { cellWidth: 22, halign: 'center' } },
  })

  /* ---- Uma seção por grupo RS ---- */
  for (const g of grupos) {
    doc.addPage()
    doc.setFillColor(...AMARELO)
    doc.roundedRect(M, TOPO - 1, 20, 8, 1.5, 1.5, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...GRAFITE)
    doc.text(rotuloRS(g.rs), M + 10, TOPO + 4.4, { align: 'center' })
    doc.setFontSize(12)
    doc.text(lat(RS[g.rs].oficial), M + 24, TOPO + 4.4)
    const pend = g.registros.filter((r) => !finalizado(r)).length
    nota(
      `Informação a registar: ${RS[g.rs].resumo}  Registros: ${g.registros.length} (${g.registros.length - pend} finalizados, ${pend} pendentes). Período: ${f.periodo}.`,
      TOPO + 12,
    )

    const iRub = g.colunas.findIndex((c) => c.rubrica)
    const total = g.colunas.reduce((s, c) => s + c.largura, 0)
    const linhasRub = g.registros.map(rubricasDe)

    tabela({
      startY: TOPO + 17,
      // "Intervenção: Nome" vira duas linhas no cabeçalho, em vez de quebrar a palavra
      head: [g.colunas.map((c) => lat(c.titulo.replace(': ', ':\n')))],
      body: g.registros.map((r) => g.colunas.map((c) => (c.rubrica ? '' : lat(textoCelula(c, c.valor(r)))))),
      styles: { font: 'helvetica', fontSize: 6.8, cellPadding: 1.3, lineColor: LINHA, lineWidth: 0.15, textColor: GRAFITE, valign: 'top', overflow: 'linebreak' },
      headStyles: { fillColor: AMARELO_CLARO, textColor: GRAFITE, fontStyle: 'bold', fontSize: 6.4 },
      columnStyles: Object.fromEntries(g.colunas.map((c, i) => [i, { cellWidth: ((W - 2 * M) * c.largura) / total }])),
      didParseCell: (d) => {
        // Reserva altura para uma miniatura por assinante
        if (d.section === 'body' && d.column.index === iRub) {
          d.cell.styles.minCellHeight = Math.max(8, linhasRub[d.row.index].length * 12.5 + 1)
        }
      },
      didDrawCell: (d) => {
        if (d.section !== 'body' || d.column.index !== iRub) return
        const itens = linhasRub[d.row.index]
        const { x, y, width } = d.cell
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(5.2)
        doc.setTextColor(...CINZA)
        if (!itens.length) {
          doc.text(lat(finalizado(g.registros[d.row.index]) ? termos(g.rs).Feito : 'Pendente'), x + 1.3, y + 3.6)
          return
        }
        itens.forEach((it, i) => {
          const y0 = y + 1 + i * 12.5
          if (it.imagem) {
            try {
              doc.addImage(it.imagem, 'PNG', x + 1.3, y0, Math.min(width - 2.6, 24), 6.4, undefined, 'FAST')
            } catch {
              // imagem inválida: fica só a legenda
            }
          } else {
            // Sem miniatura: linha em branco, como no papel
            doc.setDrawColor(...LINHA)
            doc.line(x + 1.3, y0 + 6, x + Math.min(width - 1.3, 26), y0 + 6)
          }
          doc.text(doc.splitTextToSize(lat(it.legenda), width - 2.6).slice(0, 2), x + 1.3, y0 + 8.6)
        })
      },
    })
  }

  /* ---- Anexo fotográfico: todas as fotos de cada registro (relatórios, intervenções, documentos assinados) ---- */
  const comFotos = grupos.flatMap((g) => g.registros).map((r) => ({ r, fotos: fotosDoRegistro(r) })).filter((x) => x.fotos.length)
  if (comFotos.length) {
    doc.addPage()
    titulo('Anexo fotográfico', TOPO + 4)
    nota(`Fotos de ${comFotos.length} ${comFotos.length === 1 ? 'registro' : 'registros'}, na ordem das tabelas.`, TOPO + 9)
    const POR_LINHA = 6
    const GAP = 3
    const lado = (W - 2 * M - GAP * (POR_LINHA - 1)) / POR_LINHA
    const LEGENDA = 7
    const FIM = H - 16
    let y = TOPO + 14
    for (const { r, fotos } of comFotos) {
      // Cabeçalho do registro junto com a primeira linha de fotos
      if (y + 7 + lado + LEGENDA > FIM) {
        doc.addPage()
        y = TOPO + 4
      }
      doc.setFillColor(...AMARELO)
      doc.rect(M, y, 2, 5, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(...GRAFITE)
      doc.text(lat(`${r.codigo}, ${RS[r.rs].titulo}`), M + 4, y + 3.8)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...CINZA)
      const itensTxt = r.itens.length ? `. ${r.itens.join(', ')}` : ''
      doc.text(lat(`${dataBR(dataDoRegistro(r))}${itensTxt}`), W - M, y + 3.8, { align: 'right' })
      y += 7
      for (let i = 0; i < fotos.length; i++) {
        const col = i % POR_LINHA
        if (col === 0 && i > 0) y += lado + LEGENDA
        if (col === 0 && y + lado + LEGENDA > FIM) {
          doc.addPage()
          y = TOPO + 4
        }
        const x = M + col * (lado + GAP)
        doc.setDrawColor(...LINHA)
        doc.setLineWidth(0.2)
        doc.rect(x, y, lado, lado)
        const url = await fotoDataURL(fotos[i].id).catch(() => null)
        if (url) {
          try {
            const { width, height } = doc.getImageProperties(url)
            const k = Math.min((lado - 1) / width, (lado - 1) / height)
            doc.addImage(url, 'JPEG', x + (lado - width * k) / 2, y + (lado - height * k) / 2, width * k, height * k, undefined, 'FAST')
          } catch {
            // foto ilegível: fica a moldura com a legenda
          }
        }
        doc.setFontSize(6.5)
        doc.setTextColor(...CINZA)
        doc.text(doc.splitTextToSize(lat(fotos[i].legenda), lado).slice(0, 2), x, y + lado + 3)
      }
      y += lado + LEGENDA + 4
    }
  }

  if (movimentacoes) {
    doc.addPage()
    titulo('Histórico de movimentações dos documentos', TOPO + 4)
    const eventos = registros
      .flatMap((r) => (r.eventos || []).map((e) => ({ ...e, codigo: r.codigo })))
      .sort((a, b) => a.em.localeCompare(b.em))
    tabela({
      startY: TOPO + 8,
      head: [['Data e hora', 'Registro', lat('Movimentação'), 'Responsável']],
      body: eventos.map((e) => [lat(dataHoraBR(e.em)), e.codigo, lat(e.texto), lat(e.por)]),
      styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 1.4, lineColor: LINHA, lineWidth: 0.15, textColor: GRAFITE },
      columnStyles: { 0: { cellWidth: 34 }, 1: { cellWidth: 26 }, 3: { cellWidth: 44 } },
    })
  }

  /* ---- Cabeçalho e rodapé formais em todas as páginas ---- */
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    const y = 8
    const h = 15
    const c1 = 70
    const c3 = 56
    doc.setDrawColor(...GRAFITE)
    doc.setLineWidth(0.3)
    doc.rect(M, y, W - 2 * M, h)
    doc.line(M + c1, y, M + c1, y + h)
    doc.line(W - M - c3, y, W - M - c3, y + h)
    doc.setFillColor(...AMARELO)
    doc.rect(M, y, 3, h, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(...GRAFITE)
    doc.text('VIGORA', M + 6, y + 6)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.text(lat('Registros de segurança contra incêndio'), M + 6, y + 11)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text(lat(ident.razao), M + c1 + 4, y + 6)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(...CINZA)
    doc.text(doc.splitTextToSize(lat([ident.endereco, ident.documento].filter(Boolean).join('. ')), W - 2 * M - c1 - c3 - 8), M + c1 + 4, y + 10)

    doc.setFontSize(7.5)
    doc.setTextColor(...GRAFITE)
    doc.text(lat(`Emitido em ${emitido.slice(0, 10)}`), W - M - c3 + 4, y + 6)
    doc.setFont('helvetica', 'bold')
    doc.text(lat(`Página ${p} de ${paginas}`), W - M - c3 + 4, y + 11)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(...CINZA)
    doc.setDrawColor(...LINHA)
    doc.line(M, H - 11, W - M, H - 11)
    doc.text(lat(`Período: ${f.periodo}. Documento gerado pelo Vigora em ${emitido}, por ${autor.nome}.`), M, H - 7)
    doc.text(lat('Art. 201.º, Registros de segurança'), W - M, H - 7, { align: 'right' })
  }
  return doc.output('blob')
}

/* ---------- Documentos completos (ZIP) ---------- */

/**
 * Um PDF completo por registro (com fotos, rubricas e espaços de assinatura), separados em
 * pastas por RS, mais a planilha de todos eles. `onProgresso(feitos, total)` acompanha.
 */
export async function gerarZipDocumentos(registros, filtros, { movimentacoes = false, onProgresso } = {}) {
  const [{ zipSync }, { gerarDocumento }] = await Promise.all([import('fflate'), import('./pdf')])
  const arquivos = {}
  const ordenados = agrupar(registros).flatMap((g) => g.registros)
  for (let i = 0; i < ordenados.length; i++) {
    const r = ordenados[i]
    const blob = await gerarDocumento(r)
    const pasta = rotuloRS(r.rs).replace(' ', '')
    arquivos[`${pasta}/${r.codigo}.pdf`] = new Uint8Array(await blob.arrayBuffer())
    // Os anexos originais (relatório da empresa, documento assinado, fotos) vão junto
    const usados = new Set()
    for (const a of arquivosDoRegistro(r)) {
      const bruto = await arquivoDoAnexo(`${a.id}#${a.nome}`).catch(() => null)
      if (!bruto) continue
      let nome = a.nome.replace(/[\\/:*?"<>|]/g, '_') || 'anexo'
      for (let n = 2; usados.has(nome); n++) nome = nome.replace(/(\.[^.]*)?$/, ` (${n})$1`)
      usados.add(nome)
      arquivos[`${pasta}/${r.codigo} anexos/${nome}`] = new Uint8Array(await bruto.arrayBuffer())
    }
    onProgresso?.(i + 1, ordenados.length)
  }
  const planilhaBlob = await gerarXLSX(registros, filtros, { movimentacoes })
  arquivos['registros.xlsx'] = new Uint8Array(await planilhaBlob.arrayBuffer())
  // PDFs já são comprimidos: guardar sem recomprimir é mais rápido
  const zip = zipSync(arquivos, { level: 0 })
  return new Blob([zip], { type: 'application/zip' })
}

/* ---------- Baixar ou compartilhar ---------- */

export function baixar(blob, nome) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function podeCompartilhar(blob, nome) {
  try {
    const arquivo = new File([blob], nome, { type: blob.type })
    return !!navigator.canShare?.({ files: [arquivo] })
  } catch {
    return false
  }
}

/** Compartilha pelo menu do sistema (WhatsApp, e-mail...). Devolve false se o aparelho não suporta. */
export async function compartilhar(blob, nome, texto) {
  const arquivo = new File([blob], nome, { type: blob.type })
  if (!navigator.canShare?.({ files: [arquivo] })) return false
  try {
    await navigator.share({ files: [arquivo], title: nome, text: texto })
  } catch (e) {
    // a pessoa fechou o menu: não é erro
    if (e?.name !== 'AbortError') throw e
  }
  return true
}
