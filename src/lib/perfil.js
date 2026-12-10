import { useSyncExternalStore } from 'react'
import { perfis } from '../data/mock'

// Perfil que está usando o app. Enquanto não há backend, dá para trocar para demonstrar
// o pedido de assinatura chegando em outra pessoa.

const KEY = 'sa:perfil'
const ouvintes = new Set()

function inicial() {
  try {
    const nome = localStorage.getItem(KEY)
    return perfis.find((p) => p.nome === nome) || perfis[0]
  } catch {
    return perfis[0]
  }
}

let ativo = inicial()

export function perfilAtivo() {
  return ativo
}

export function trocarPerfil(nome) {
  ativo = perfis.find((p) => p.nome === nome) || perfis[0]
  try {
    localStorage.setItem(KEY, ativo.nome)
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

export function usePerfil() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => ativo,
  )
}
