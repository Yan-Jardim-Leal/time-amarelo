import { useSyncExternalStore } from 'react'

// Dados do MAP (Medidas de Autoproteção) importado, guardados no navegador.

const KEY = 'sa:map-v1'
const ouvintes = new Set()

let dados = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
})()

export function useMAP() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => dados,
  )
}

export function mapAtual() {
  return dados
}

/** Guarda só os valores (sem as linhas de origem) e a data da importação. */
export function salvarMAP(novo) {
  dados = { ...novo, importadoEm: new Date().toISOString() }
  try {
    localStorage.setItem(KEY, JSON.stringify(dados))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}
