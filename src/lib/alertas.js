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

const chave = (id, data, limiar) => `${id}|${data}|${limiar}`

/** Calcula os alertas que ainda não foram disparados. */
export function alertasPendentes(elementos = todosElementos()) {
  const enviados = new Set(log.map((l) => l.chave))
  const novos = []
  for (const el of elementos) {
    if (!el.proximaManutencao) continue
    const d = diasAte(el.proximaManutencao)
    // O limiar mais apertado já alcançado: se faltam 5 dias, vale o de 7 (não manda os de 60, 30 e 15 de uma vez)
    const limiar = d < 0 ? 0 : [...alertasDe(el)].sort((a, b) => a - b).find((x) => d <= x)
    if (limiar === undefined) continue
    const k = chave(el.id, el.proximaManutencao, limiar)
    if (enviados.has(k)) continue
    novos.push({ chave: k, id: el.id, tipo: el.tipo, limiar, dias: d, data: el.proximaManutencao, responsaveis: responsaveisDe(el) })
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
      new Notification('Sinal Amarelo', {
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
  if (a.dias < 0) return `${a.id} (${a.tipo.toLowerCase()}) está com a manutenção vencida há ${-a.dias} ${-a.dias === 1 ? 'dia' : 'dias'}.`
  if (a.dias === 0) return `A manutenção de ${a.id} (${a.tipo.toLowerCase()}) vence hoje.`
  return `A manutenção de ${a.id} (${a.tipo.toLowerCase()}) vence em ${a.dias} ${a.dias === 1 ? 'dia' : 'dias'}.`
}

/** Para testes e demonstração: esquece os alertas já disparados. */
export function limparLogAlertas() {
  publicar([])
}
