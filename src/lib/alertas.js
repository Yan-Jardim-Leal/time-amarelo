import { useSyncExternalStore } from 'react'
import { perfis } from '../data/mock'
import { alertasDe, configAlertas, diasAte, responsaveisDe, todosElementos } from './elementos-store'

/*
 * Alertas de manutenção periódica.
 *
 * Cada elemento tem uma lista de "dias antes" (padrão: 60, 30, 15 e 7). Quando faltam esses
 * dias ou menos para a próxima manutenção, o alerta dispara uma vez para aquela data:
 * aparece como pop-up no app (e notificação do navegador, se permitida) e gera um e-mail
 * para cada responsável. Vencida, dispara um último alerta.
 *
 * Ainda não há servidor de e-mail: os e-mails ficam registrados no histórico de avisos,
 * prontos para serem enviados quando o backend existir.
 */

const KEY = 'sa:alertas-log-v1'
const ouvintes = new Set()

let log = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
})()

function publicar(novo) {
  log = novo.slice(0, 300)
  try {
    localStorage.setItem(KEY, JSON.stringify(log))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

export function useLogAlertas() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => log,
  )
}

const chave = (id, op, data, limiar) => `${id}|${op}|${data}|${limiar}`

// Em atraso, o aviso se repete a cada 7 dias até a operação ser registrada
const REPETIR_ATRASO = 7

/** Calcula os alertas que ainda não foram disparados, um por operação de cada elemento. */
export function alertasPendentes(elementos = todosElementos()) {
  const enviados = new Set(log.map((l) => l.chave))
  const novos = []
  for (const el of elementos) {
    // Um ciclo de um mês não comporta avisos de 60 ou 30 dias: valem só os que cabem no ciclo
    for (const op of el.operacoes || []) {
      if (!op.proxima) continue
      const d = diasAte(op.proxima)
      const cabem = alertasDe(el).filter((x) => x < op.periodicidade * 30)
      // O limiar mais apertado já alcançado: se faltam 5 dias, vale o de 7 (não manda os de 60, 30 e 15 de uma vez).
      // Vencida, o limiar é negativo: -0, -7, -14... para avisar de novo a cada semana de atraso.
      const limiar = d < 0 ? -Math.floor(-d / REPETIR_ATRASO) * REPETIR_ATRASO : [...cabem].sort((a, b) => a - b).find((x) => d <= x)
      if (limiar === undefined) continue
      const k = chave(el.id, op.id, op.proxima, limiar)
      if (enviados.has(k)) continue
      novos.push({ chave: k, id: el.id, tipo: el.tipo, operacao: op.nome, limiar, dias: d, data: op.proxima, responsaveis: responsaveisDe(el) })
    }
  }
  return novos.sort((a, b) => a.dias - b.dias)
}

/** Dispara os alertas pendentes: registra pop-up e e-mails. Devolve os disparados. */
export function dispararAlertas() {
  const cfg = configAlertas()
  const novos = alertasPendentes()
  if (!novos.length) return []
  const agora = new Date().toISOString()
  const entradas = novos.map((a) => ({
    ...a,
    em: agora,
    popup: cfg.popup,
    emails: cfg.email
      ? a.responsaveis.map((nome) => ({ nome, email: perfis.find((p) => p.nome === nome)?.email || '' })).filter((x) => x.email)
      : [],
  }))
  publicar([...entradas, ...log])

  if (cfg.popup && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      const n = entradas.length
      new Notification('Vigora', {
        body: n === 1 ? textoAlerta(entradas[0]) : `${n} manutenções precisam de atenção.`,
        icon: '/favicon.svg',
      })
    } catch {
      // alguns navegadores só notificam via service worker
    }
  }
  return entradas
}

export function textoAlerta(a) {
  // Avisos antigos (antes das operações) não têm o nome da operação
  // (os nomes têm gêneros diferentes, por isso a frase evita artigo e particípio)
  const inicio = `${a.operacao || 'Manutenção'} de ${a.id} (${a.tipo.toLowerCase()})`
  const n = (x) => `${x} ${x === 1 ? 'dia' : 'dias'}`
  if (a.dias < 0) return `${inicio}: venceu há ${n(-a.dias)}.`
  if (a.dias === 0) return `${inicio}: vence hoje.`
  return `${inicio}: vence em ${n(a.dias)}.`
}

/** Para testes e demonstração: esquece os alertas já disparados. */
export function limparLogAlertas() {
  publicar([])
}
