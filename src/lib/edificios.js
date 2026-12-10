import { useSyncExternalStore } from 'react'
import { gravarArquivo, lerArquivo, apagarArquivo } from './db'
import { FORA_EDIFICIO, apagarDadosDoEdificio, gerarBackup, restaurarBackup } from './backup'
import { identificacao } from './map-store'

/*
 * Vários edifícios no mesmo aparelho.
 *
 * O edifício aberto usa as chaves de sempre (sa:registros-v4, sa:elementos-v1, plantas e fotos no
 * IndexedDB...). Os outros ficam guardados como uma cópia completa (o mesmo formato do backup) no
 * IndexedDB, em "edificio:<id>". Trocar de edifício guarda a cópia do aberto, carrega a do escolhido
 * e recarrega o app. Cargos, tutorial e quem está conectado valem para todos os edifícios.
 *
 * sa:edificios-v1 = { ativo: id, lista: [{ id, nome, criadoEm, atualizadoEm }] }
 */

const KEY = 'sa:edificios-v1'
const ouvintes = new Set()

const novoId = () => `ed-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

function ler() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    if (v?.ativo && Array.isArray(v.lista)) return v
  } catch {
    // sem armazenamento
  }
  // Primeira vez: o edifício que já está no aparelho vira o primeiro da lista
  const id = novoId()
  return { ativo: id, lista: [{ id, nome: identificacao().nome, criadoEm: new Date().toISOString(), atualizadoEm: null }] }
}

let estado = ler()

function gravar(novo) {
  estado = novo
  try {
    localStorage.setItem(KEY, JSON.stringify(estado))
  } catch {
    // segue só em memória
  }
  ouvintes.forEach((f) => f())
}

export function useEdificios() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => estado,
  )
}

export function listaEdificios() {
  return estado.lista
}

// O nome do aberto acompanha o MAP ou os dados inseridos à mão
function comNomeAtual(e) {
  return { ...e, lista: e.lista.map((x) => (x.id === e.ativo ? { ...x, nome: identificacao().nome } : x)) }
}

/** Guarda a cópia do edifício aberto. Só segue se a cópia foi mesmo gravada. */
async function guardarAberto() {
  const blob = await gerarBackup({ fora: FORA_EDIFICIO, interno: true })
  await gravarArquivo(`edificio:${estado.ativo}`, blob)
  const conferido = await lerArquivo(`edificio:${estado.ativo}`)
  if (!conferido || conferido.size !== blob.size) throw new Error('Não foi possível guardar os dados deste edifício. Nada foi trocado.')
  return { ...comNomeAtual(estado), lista: comNomeAtual(estado).lista.map((x) => (x.id === estado.ativo ? { ...x, atualizadoEm: new Date().toISOString() } : x)) }
}

/** Fecha o edifício aberto e abre outro. O app recarrega no fim. */
export async function trocarEdificio(id) {
  if (id === estado.ativo || !estado.lista.some((x) => x.id === id)) return
  const depois = await guardarAberto()
  const copia = await lerArquivo(`edificio:${id}`)
  if (copia) await restaurarBackup(JSON.parse(await copia.text()), { fora: FORA_EDIFICIO })
  else await abrirVazio(estado.lista.find((x) => x.id === id)?.nome)
  gravar({ ...depois, ativo: id })
  location.reload()
}

/** Cria um edifício vazio e abre: o app volta ao primeiro acesso (manual, MAP ou pranchas). */
export async function novoEdificio(nome) {
  const depois = await guardarAberto()
  const id = novoId()
  await abrirVazio(nome)
  gravar({ ativo: id, lista: [...depois.lista, { id, nome: nome.trim(), criadoEm: new Date().toISOString(), atualizadoEm: null }] })
  location.reload()
}

/** Remove um edifício que não está aberto, com a cópia guardada. */
export async function removerEdificio(id) {
  if (id === estado.ativo) return false
  await apagarArquivo(`edificio:${id}`).catch(() => {})
  gravar({ ...estado, lista: estado.lista.filter((x) => x.id !== id) })
  return true
}

/** Dados de um edifício novo: listas vazias (e não os exemplos) e o nome já no lugar. */
async function abrirVazio(nome) {
  await apagarDadosDoEdificio(FORA_EDIFICIO)
  const vazio = { 'sa:registros-v4': '[]', 'sa:elementos-v1': '[]', 'sa:lixeira-v1': '[]', 'sa:prazos-v1': '[]', 'sa:alertas-log-v1': '[]' }
  for (const [k, v] of Object.entries(vazio)) localStorage.setItem(k, v)
  localStorage.setItem(
    'sa:map-v1',
    JSON.stringify({ estabelecimento: (nome || 'Novo edifício').trim(), manual: true, utilizacoes: [], medidas: [], contactos: [], equipa: [], importadoEm: new Date().toISOString() }),
  )
}

/** Sem lista gravada ainda, grava a de agora (para o primeiro edifício ganhar um id fixo). */
export function garantirEdificios() {
  try {
    if (!localStorage.getItem(KEY)) gravar(comNomeAtual(estado))
  } catch {
    // segue
  }
}
