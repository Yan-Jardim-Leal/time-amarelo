import { MOEDA } from '../data/registros'

const pad = (n) => String(n).padStart(2, '0')

export function dataBR(iso) {
  if (!iso) return ''
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export function dataHoraBR(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function haQuanto(iso) {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  return `há ${dias} dias`
}

export function dinheiro(v) {
  const n = Number(v)
  if (!n) return 'Sem custo'
  return `${MOEDA} ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Resultado por item agrupado: "Conforme: EX-014, EX-015. Não conforme: HD-03." */
export function textoResultados(v) {
  const grupos = {}
  for (const [id, r] of Object.entries(v || {})) (grupos[r] ||= []).push(id)
  return Object.entries(grupos)
    .map(([r, ids]) => `${r}: ${ids.join(', ')}`)
    .join('. ')
}

/** "Porta corta-fogo encravada (IN-PCF-B), até 10/01/2027; ..." */
export function textoNaoConformidades(lista) {
  return (lista || [])
    .filter((n) => n.descricao?.trim())
    .map((n) => `${n.descricao.trim()}${n.item ? ` (${n.item})` : ''}${n.prazo ? `, até ${dataBR(n.prazo)}` : ''}`)
    .join('; ')
}

/** Texto de exibição para o valor de um campo definido em src/data/registros.js */
export function valorCampo(campo, v) {
  if (v === undefined || v === null || v === '') return ''
  switch (campo.tipo) {
    case 'pessoa':
      return campo.partes.map((p) => v[p]).filter(Boolean).join(', ')
    case 'money':
      return dinheiro(v)
    case 'date':
      return dataBR(v)
    case 'datetime':
      return dataHoraBR(v)
    case 'prazo':
      return dataBR(v)
    case 'fotos':
      return v.length ? `${v.length} ${v.length === 1 ? 'foto' : 'fotos'}` : ''
    case 'minutos':
      return `${v} min`
    case 'signature':
      return 'Assinado'
    case 'checklist':
      return ''
    case 'resultados':
      return textoResultados(v)
    case 'naoConformidades':
      return textoNaoConformidades(v)
    default:
      return String(v)
  }
}

const RESPOSTA = { sim: 'Sim', nao: 'Não', na: 'N/A' }

/** Linhas [rótulo, texto] de um campo; a lista de sim ou não vira uma linha por pergunta. */
export function linhasCampo(campo, v) {
  if (campo.tipo === 'secao') return []
  if (campo.tipo === 'checklist') {
    return campo.perguntas
      .filter((q) => v?.[q]?.r)
      .map((q) => [q, [RESPOSTA[v[q].r], v[q].obs].filter(Boolean).join(': ')])
  }
  const texto = valorCampo(campo, v)
  return texto ? [[campo.rotulo, texto]] : []
}
