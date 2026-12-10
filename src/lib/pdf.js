import { RS, rotuloRS, termos } from '../data/registros'
import { acharItem, ondeFica } from './elementos-store'
import { etapaAtual, etapasDe, finalizado, registrarEvento } from './registros-store'
import { fotoDataURL } from './fotos'
import { perfilAtivo } from './perfil'
import { dataBR, dataHoraBR, linhasCampo } from './formatar'

/*
 * Documento do registro em PDF (A4), com um espaço para rubricar (ou assinar, no RS 7) à mão para cada
 * assinante escolhido. Quem já assinou no app aparece com a assinatura desenhada.
 * O jsPDF é carregado só quando alguém pede o documento.
 */

const M = 18 // margem
const L = 210 - M * 2 // largura útil
const AMARELO = [247, 181, 0]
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
      y = M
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
        doc.addImage(url, 'JPEG', M + col * (lado + 3), y, lado, lado, undefined, 'FAST')
      } catch {
        // foto ilegível: pula
      }
      if (col === 3 || i === ids.length - 1) y += lado + 3
    }
  }

  /* Cabeçalho com a faixa de sinalização */
  doc.setFillColor(...AMARELO)
  doc.rect(0, 0, 210, 24, 'F')
  doc.setFillColor(...GRAFITE)
  for (let x = -10; x < 220; x += 8) doc.triangle(x, 24, x + 4, 24, x + 8, 21, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(...GRAFITE)
  doc.text('Sinal Amarelo', M, 13)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(t('Registro de segurança contra incêndio'), 210 - M, 13, { align: 'right' })
  y = 34

  texto(`${rotuloRS(reg.rs)}: ${def.titulo}`, { tam: 17, negrito: true, espaco: 1 })
  texto(reg.codigo, { tam: 11, cor: CINZA, espaco: 5 })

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
  linha('Anexos', reg.relato.anexos?.join(', '))

  for (const e of etapasDe(reg)) {
    const d = reg.etapas[e.id]
    if (!d || e.assinatura) continue
    secao(e.nome)
    linha('Registrado', `${dataHoraBR(d.em)}, por ${d.por}`)
    for (const c of e.campos) for (const [k, v] of linhasCampo(c, d.valores?.[c.k])) linha(k, v)
    for (const c of e.campos.filter((x) => x.tipo === 'fotos')) await fotos(d.valores?.[c.k] || [])
    linha('Observações', d.obs)
    linha('Anexos', d.anexos?.join(', '))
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

  /* Rodapé em todas as páginas */
  const total = doc.getNumberOfPages()
  for (let p = 1; p <= total; p++) {
    doc.setPage(p)
    doc.setFontSize(8)
    doc.setTextColor(...CINZA)
    doc.text(t(`Gerado em ${dataHoraBR(new Date().toISOString())} por ${perfilAtivo().nome}`), M, 297 - 10)
    doc.text(`${reg.codigo}, página ${p} de ${total}`, 210 - M, 297 - 10, { align: 'right' })
  }

  return doc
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
  const url = doc.output('bloburl')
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
