import { RS, rotuloRS, termos } from '../data/registros'
import { acharItem, ondeFica } from './elementos-store'
import { etapaAtual, etapasDe, finalizado, registrarEvento } from './registros-store'
import { fotoDataURL } from './fotos'
import { identificacao } from './map-store'
import { fotosDosAnexos, nomeAnexo } from './anexos'
import { perfilAtivo } from './perfil'
import { dataBR, dataHoraBR, linhasCampo } from './formatar'

/*
 * Documento do registro em PDF (A4), com um espaço para rubricar (ou assinar, no RS 7) à mão para cada
 * assinante escolhido. Quem já assinou no app aparece com a assinatura desenhada.
 * O jsPDF é carregado só quando alguém pede o documento.
 */

const M = 18 // margem
const L = 210 - M * 2 // largura útil
const AMARELO = [255, 117, 31]
const GRAFITE = [31, 29, 26]
const CINZA = [102, 99, 91]

// As fontes padrão do PDF só têm Latin-1: troca "CO₂" por "CO2" e descarta o resto
function t(texto) {
  return [...String(texto ?? '')]
    .map((c) => {
      if (c.charCodeAt(0) <= 255) return c
      const n = c.normalize('NFKC')
      return n.charCodeAt(0) <= 255 ? n : ''
    })
    .join('')
}

async function montar(reg) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const def = RS[reg.rs]
  const T = termos(reg.rs)
  let y = 0

  const quebra = (altura) => {
    if (y + altura > 297 - 22) {
      doc.addPage()
      y = 32
    }
  }

  const texto = (s, { tam = 10, negrito = false, cor = GRAFITE, x = M, largura = L, espaco = 1.5 } = {}) => {
    doc.setFont('helvetica', negrito ? 'bold' : 'normal')
    doc.setFontSize(tam)
    doc.setTextColor(...cor)
    const linhas = doc.splitTextToSize(t(s), largura)
    const h = linhas.length * tam * 0.42
    quebra(h)
    doc.text(linhas, x, y + tam * 0.35)
    y += h + espaco
  }

  const secao = (titulo) => {
    quebra(16)
    y += 4
    doc.setFillColor(...AMARELO)
    doc.rect(M, y, 3, 6, 'F')
    texto(titulo, { tam: 12, negrito: true, x: M + 6, espaco: 3 })
  }

  const linha = (rotulo, valor) => {
    if (!valor) return
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    const linhas = doc.splitTextToSize(t(valor), L - 52)
    const h = linhas.length * 4
    quebra(h)
    doc.setTextColor(...CINZA)
    doc.text(t(rotulo), M, y + 3.3)
    doc.setTextColor(...GRAFITE)
    doc.text(linhas, M + 52, y + 3.3)
    y += h + 1.5
  }

  // Fotos em linha, quatro por linha
  const fotos = async (ids) => {
    const lado = (L - 9) / 4
    for (let i = 0; i < ids.length; i++) {
      const url = await fotoDataURL(ids[i]).catch(() => null)
      if (!url) continue
      const col = i % 4
      if (col === 0) quebra(lado + 3)
      try {
        // Cabe no quadrado sem distorcer (o relatório fotografado costuma ser retrato)
        const { width, height } = doc.getImageProperties(url)
        const k = Math.min(lado / width, lado / height)
        const w = width * k
        const h = height * k
        doc.addImage(url, 'JPEG', M + col * (lado + 3) + (lado - w) / 2, y + (lado - h) / 2, w, h, undefined, 'FAST')
      } catch {
        // foto ilegível: pula
      }
      if (col === 3 || i === ids.length - 1) y += lado + 3
    }
  }

  /* Cabeçalho formal: identificação, grupo do Art. 201.º e código do registro */
  const cab = (pagina, total) => {
    doc.setPage(pagina)
    doc.setDrawColor(...GRAFITE)
    doc.setLineWidth(0.3)
    doc.rect(M, 8, L, 16)
    doc.line(M + 56, 8, M + 56, 24)
    doc.line(M + L - 40, 8, M + L - 40, 24)
    doc.setFillColor(...AMARELO)
    doc.rect(M, 8, 3, 16, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(...GRAFITE)
    doc.text('VIGORA', M + 6, 14)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.text(t('Registros de segurança'), M + 6, 19)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.text(t(identificacao().razao), M + 60, 14)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(...CINZA)
    doc.text(doc.splitTextToSize(t([identificacao().endereco, identificacao().documento].filter(Boolean).join('. ')), L - 104), M + 60, 18)
    doc.setFontSize(7.5)
    doc.setTextColor(...GRAFITE)
    doc.setFont('helvetica', 'bold')
    doc.text(reg.codigo, M + L - 36, 14)
    doc.setFont('helvetica', 'normal')
    doc.text(t(`Página ${pagina} de ${total}`), M + L - 36, 19)
  }
  y = 32

  texto(`${rotuloRS(reg.rs)}. ${def.oficial}`, { tam: 14, negrito: true, espaco: 1 })
  texto(`Informação a registrar: ${def.resumo}`, { tam: 8.5, cor: CINZA, espaco: 4 })

  linha('Registro', `${reg.codigo}, ${def.titulo.toLowerCase()}`)
  linha('Edifício', reg.edificio)
  linha('Aberto em', `${dataHoraBR(reg.criadoEm)}, por ${reg.autor}`)
  linha('Situação', finalizado(reg) ? 'Finalizado' : `Pendente: ${etapaAtual(reg).nome.toLowerCase()}`)

  if (reg.itens.length) {
    secao(def.alvo === 'instalacoes' ? 'Instalações' : 'Equipamentos')
    for (const id of reg.itens) {
      const it = acharItem(id)
      linha(id, it ? `${it.tipo}, ${it.detalhe}. ${ondeFica(it)}` : id)
    }
  }

  secao('Relato')
  for (const c of def.relato) for (const [k, v] of linhasCampo(c, reg.relato.valores[c.k])) linha(k, v)
  linha(def.obsObrigatoria ? 'Descrição' : 'Observações', reg.relato.obs)
  linha('Anexos', reg.relato.anexos?.map(nomeAnexo).join(', '))
  await fotos(fotosDosAnexos(reg.relato.anexos))

  for (const e of etapasDe(reg)) {
    const d = reg.etapas[e.id]
    if (!d || e.assinatura) continue
    secao(e.nome)
    linha('Registrado', `${dataHoraBR(d.em)}, por ${d.por}`)
    for (const c of e.campos) for (const [k, v] of linhasCampo(c, d.valores?.[c.k])) linha(k, v)
    for (const c of e.campos.filter((x) => x.tipo === 'fotos')) await fotos(d.valores?.[c.k] || [])
    linha('Observações', d.obs)
    linha('Anexos', d.anexos?.map(nomeAnexo).join(', '))
    await fotos(fotosDosAnexos(d.anexos))
  }

  /* Rubricas (ou assinaturas, no RS 7): dois quadros por linha */
  secao(`${T.nome}s`)
  const lista = reg.assinantes.length ? reg.assinantes : [{ nome: '', papel: '', assinado: null }]
  const w = (L - 6) / 2
  const h = 40
  lista.forEach((a, i) => {
    const col = i % 2
    if (col === 0) quebra(h + 4)
    const x = M + col * (w + 6)
    doc.setDrawColor(...CINZA)
    doc.setLineWidth(0.3)
    doc.roundedRect(x, y, w, h, 2, 2)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(...GRAFITE)
    doc.text(t(a.nome || 'Nome:'), x + 4, y + 6)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...CINZA)
    doc.text(t(a.papel || 'Função:'), x + 4, y + 10.5)

    if (a.assinado?.imagem) {
      try {
        doc.addImage(a.assinado.imagem, 'PNG', x + 4, y + 12, w - 8, 16, undefined, 'FAST')
      } catch {
        // imagem inválida: deixa o espaço em branco
      }
    }
    doc.setDrawColor(...GRAFITE)
    doc.line(x + 4, y + 29, x + w - 4, y + 29)
    doc.setFontSize(8)
    doc.setTextColor(...CINZA)
    if (a.assinado) {
      const como = `${T.Feito} ${a.assinado.modo === 'papel' ? 'no papel' : 'no app'}`
      doc.text(t(`${como} em ${dataBR(a.assinado.em)}`), x + 4, y + 34)
    } else {
      doc.text(T.nome, x + 4, y + 33)
      doc.text('Data: ____/____/________', x + 4, y + 37.5)
    }
    if (col === 1 || i === lista.length - 1) y += h + 4
  })

  /* Cabeçalho e rodapé em todas as páginas */
  const total = doc.getNumberOfPages()
  for (let p = 1; p <= total; p++) {
    cab(p, total)
    doc.setFontSize(7.5)
    doc.setTextColor(...CINZA)
    doc.setDrawColor(190, 188, 180)
    doc.line(M, 297 - 14, 210 - M, 297 - 14)
    doc.text(t(`Gerado em ${dataHoraBR(new Date().toISOString())} por ${perfilAtivo().nome}`), M, 297 - 9)
    doc.text(t('Art. 201.º, Registros de segurança'), 210 - M, 297 - 9, { align: 'right' })
  }

  return doc
}

/** Documento completo do registro, como arquivo (usado na exportação em lote). */
export async function gerarDocumento(reg) {
  const doc = await montar(reg)
  return doc.output('blob')
}

export async function exportarPDF(reg) {
  const doc = await montar(reg)
  doc.save(`${reg.codigo}.pdf`)
  registrarEvento(reg.codigo, 'documento', 'PDF exportado.')
}

export async function imprimir(reg) {
  const doc = await montar(reg)
  registrarEvento(reg.codigo, 'documento', 'Documento enviado para impressão.')
  doc.autoPrint()
  imprimirURL(doc.output('bloburl'))
}

/** Abre o diálogo de impressão de um PDF (URL de blob). */
export function imprimirURL(url) {
  // Celulares não imprimem PDF dentro de iframe: abre numa aba e o sistema oferece imprimir
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
    window.open(url, '_blank')
    return
  }
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'
  frame.src = url
  frame.onload = () => {
    try {
      frame.contentWindow.focus()
      frame.contentWindow.print()
    } catch {
      window.open(url, '_blank')
    }
    setTimeout(() => frame.remove(), 60000)
  }
  document.body.appendChild(frame)
}
