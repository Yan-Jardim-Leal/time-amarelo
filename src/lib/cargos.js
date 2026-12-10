import { useSyncExternalStore } from 'react'
import { perfis } from '../data/mock'
import { perfilAtivo, usePerfil } from './perfil'

/*
 * Cargos e o que cada um pode fazer no app.
 *
 * Os cargos seguem as figuras do regime de SCIE (DL 220/2008): o responsável de segurança
 * (art. 6.º) responde pelas medidas de autoproteção e designa o delegado de segurança (art. 20.º),
 * que as executa. O consultor só consulta e exporta: vê tudo, não altera nada.
 * O responsável pode mudar o cargo de cada pessoa (fica no navegador até existir um servidor).
 */

export const PERMISSOES = {
  registrar: 'Criar registros e concluir etapas',
  rubricar: 'Rubricar e assinar registros',
  equipamentos: 'Cadastrar e editar equipamentos, operações e plantas',
  edificio: 'Importar o MAP, montar o edifício e configurar avisos',
  excluir: 'Excluir registros e gerir a lixeira',
  exportar: 'Exportar relatórios e baixar backup',
  restaurar: 'Restaurar um backup',
  cargos: 'Mudar o cargo das pessoas',
}

export const CARGOS = {
  responsavel: {
    nome: 'Responsável de segurança',
    resumo: 'Responde pelas medidas de autoproteção. Pode tudo.',
    base: 'DL 220/2008, art. 6.º',
    pode: Object.keys(PERMISSOES),
  },
  delegado: {
    nome: 'Delegado de segurança',
    resumo: 'Executa as medidas de autoproteção em nome do responsável.',
    base: 'DL 220/2008, art. 20.º',
    pode: ['registrar', 'rubricar', 'equipamentos', 'edificio', 'excluir', 'exportar'],
  },
  tecnico: {
    nome: 'Técnico',
    resumo: 'Registra, mantém o cadastro de equipamentos e rubrica.',
    base: '',
    pode: ['registrar', 'rubricar', 'equipamentos', 'exportar'],
  },
  brigadista: {
    nome: 'Equipa de segurança',
    resumo: 'Registra ocorrências, anomalias e inspeções de rotina, e rubrica.',
    base: 'DL 220/2008, art. 21.º',
    pode: ['registrar', 'rubricar'],
  },
  consultor: {
    nome: 'Consultor',
    resumo: 'Só consulta: vê registros, equipamentos e relatórios e pode exportá-los. Não altera nada.',
    base: '',
    pode: ['exportar'],
  },
}

export const ORDEM_CARGOS = ['responsavel', 'delegado', 'tecnico', 'brigadista', 'consultor']

/* ---------- Cargos mudados pelo responsável ---------- */

const KEY = 'sa:cargos-v1'
const ouvintes = new Set()

let mudados = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
})()

function assinar(f) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

export function useCargos() {
  return useSyncExternalStore(assinar, () => mudados)
}

export function cargoDe(nome, m = mudados) {
  const id = m[nome] || perfis.find((p) => p.nome === nome)?.cargo || 'brigadista'
  return { id, ...CARGOS[id] }
}

/** Muda o cargo de alguém. Sempre fica ao menos um responsável de segurança. */
export function mudarCargo(nome, cargo) {
  const novo = { ...mudados, [nome]: cargo }
  const responsaveis = perfis.filter((p) => cargoDe(p.nome, novo).id === 'responsavel')
  if (!responsaveis.length) return false
  mudados = novo
  try {
    localStorage.setItem(KEY, JSON.stringify(mudados))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
  return true
}

/** Fora dos componentes: o perfil em uso pode fazer isto? */
export function pode(acao, nome = perfilAtivo().nome) {
  return cargoDe(nome).pode.includes(acao)
}

/** Nos componentes: devolve `pode(acao)` e o cargo do perfil em uso, e reage a trocas. */
export function usePermissoes() {
  const eu = usePerfil()
  const m = useCargos()
  const cargo = cargoDe(eu.nome, m)
  return { cargo, pode: (acao) => cargo.pode.includes(acao), soConsulta: !cargo.pode.includes('registrar') }
}
