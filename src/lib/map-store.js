import { useSyncExternalStore } from 'react'
import { empresa } from '../data/mock'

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

/**
 * Identificação do edifício para documentos e relatórios: com MAP (ou dados inseridos à mão),
 * vale o que veio dele; sem MAP, a empresa de exemplo.
 */
export function identificacao() {
  if (!dados?.estabelecimento) {
    return { nome: empresa.nome, razao: empresa.razao, endereco: empresa.endereco, documento: `CNPJ ${empresa.cnpj}`, exemplo: true }
  }
  return {
    nome: dados.estabelecimento,
    razao: dados.entidade || dados.estabelecimento,
    endereco: dados.morada || '',
    documento: dados.nif ? `NIF ${dados.nif}` : '',
    exemplo: false,
  }
}

/** "Razão, documento. Endereço", sem partes vazias. */
export function linhaIdentificacao(id = identificacao()) {
  return [[id.razao, id.documento].filter(Boolean).join(', '), id.endereco].filter(Boolean).join('. ')
}
