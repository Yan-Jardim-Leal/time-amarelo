import { useSyncExternalStore } from 'react'

/*
 * Prazos legais criados pelos atos em cadeia: próxima inspeção regular (DL 220/2008, art. 19.º),
 * próximo simulacro (art. 22.º, n.º 5) e revisão das medidas de autoproteção (art. 22.º, n.os 2 e 3).
 *
 * { id, chave, titulo, data: 'AAAA-MM-DD', base, origem: código do registro, feito: ISO | null }
 * `chave` agrupa prazos do mesmo tipo: um prazo novo da mesma chave substitui o anterior em aberto.
 */

const KEY = 'sa:prazos-v1'
const ouvintes = new Set()

let prazos = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
})()

function publicar(novo) {
  prazos = novo
  try {
    localStorage.setItem(KEY, JSON.stringify(prazos))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

export function usePrazos() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => prazos,
  )
}

export function todosPrazos() {
  return prazos
}

/** Agenda um prazo; o anterior em aberto com a mesma chave fica cumprido por este. */
export function agendarPrazo({ chave, titulo, data, base, origem }) {
  const agora = new Date().toISOString()
  const id = `prazo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
  publicar([...prazos.map((p) => (p.chave === chave && !p.feito ? { ...p, feito: agora, por: origem } : p)), { id, chave, titulo, data, base, origem, feito: null }])
  return id
}

export function concluirPrazo(id) {
  publicar(prazos.map((p) => (p.id === id ? { ...p, feito: new Date().toISOString() } : p)))
}

const dias = (iso) => {
  const h = new Date()
  h.setHours(0, 0, 0, 0)
  return Math.round((new Date(`${iso}T00:00:00`) - h) / 86400000)
}

const dm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4)

/** Prazos em aberto que vencem em até 30 dias ou já venceram, no formato das pendências. */
export function pendenciasDePrazos(lista = prazos) {
  return lista
    .filter((p) => !p.feito && dias(p.data) <= 30)
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((p) => {
      const d = dias(p.data)
      return {
        id: p.id,
        nivel: d < 0 ? 'critico' : 'atencao',
        titulo: `${p.titulo}: ${d < 0 ? 'fora do prazo' : d === 0 ? 'vence hoje' : `vence em ${d} ${d === 1 ? 'dia' : 'dias'}`}`,
        prazo: `${d < 0 ? 'Venceu' : 'Vence'} em ${dm(p.data)}`,
        descricao: `${p.base}. Agendado pelo registro ${p.origem}.`,
      }
    })
}
