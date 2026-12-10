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
    default:
      return String(v)
  }
}
