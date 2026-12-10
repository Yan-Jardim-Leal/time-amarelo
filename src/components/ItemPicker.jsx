import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { ondeFica } from '../lib/elementos-store'

const ORDEM_ANDAR = ['Subsolo', 'Térreo', '1º andar', '2º andar', '3º andar']

function unicos(lista, ordem) {
  const u = [...new Set(lista)]
  return ordem ? u.sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b)) : u.sort((a, b) => a.localeCompare(b))
}

/** Lista de equipamentos ou instalações cadastrados, com filtros e seleção múltipla. */
export default function ItemPicker({ itens, selecionados, onChange }) {
  const [busca, setBusca] = useState('')
  const [andar, setAndar] = useState('')
  const [local, setLocal] = useState('')
  const [tipo, setTipo] = useState('')

  const andares = unicos(itens.map((i) => i.andar), ORDEM_ANDAR)
  const locais = unicos(itens.filter((i) => !andar || i.andar === andar).map((i) => i.local))
  const tipos = unicos(itens.map((i) => i.tipo))

  const termo = busca.trim().toUpperCase()
  const visiveis = itens.filter(
    (i) =>
      (!termo || i.id.toUpperCase().includes(termo)) &&
      (!andar || i.andar === andar) &&
      (!local || i.local === local) &&
      (!tipo || i.tipo === tipo),
  )
  const filtrando = termo || andar || local || tipo
  const todosVisiveisMarcados = visiveis.length > 0 && visiveis.every((i) => selecionados.includes(i.id))

  function alternar(id) {
    onChange(selecionados.includes(id) ? selecionados.filter((s) => s !== id) : [...selecionados, id])
  }

  function marcarVisiveis() {
    const ids = visiveis.map((i) => i.id)
    onChange(
      todosVisiveisMarcados
        ? selecionados.filter((s) => !ids.includes(s))
        : [...selecionados, ...ids.filter((id) => !selecionados.includes(id))],
    )
  }

  function limpar() {
    setBusca('')
    setAndar('')
    setLocal('')
    setTipo('')
  }

  return (
    <div className="picker">
      <div className="picker-search">
        <Search size={18} aria-hidden />
        <input
          className="input"
          placeholder="Buscar por código"
          aria-label="Buscar por código"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          autoCapitalize="characters"
        />
      </div>

      <div className="filters" role="group" aria-label="Filtros">
        <Filtro rotulo="Andar" valor={andar} opcoes={andares} onChange={(v) => {
          setAndar(v)
          if (v && local && !itens.some((i) => i.andar === v && i.local === local)) setLocal('')
        }} />
        <Filtro rotulo="Local" valor={local} opcoes={locais} onChange={setLocal} />
        <Filtro rotulo="Tipo" valor={tipo} opcoes={tipos} onChange={setTipo} />
        <AnimatePresence>
          {filtrando && (
            <motion.button
              type="button"
              className="filter filter-clear"
              onClick={limpar}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
            >
              <X size={14} /> Limpar
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <div className="picker-bar">
        <span>
          {visiveis.length === itens.length ? `${itens.length} cadastrados` : `${visiveis.length} de ${itens.length}`}
          {selecionados.length > 0 && <strong className="picker-sel">, {selecionados.length} marcados</strong>}
        </span>
        {visiveis.length > 1 && (
          <button type="button" className="link-btn picker-all" onClick={marcarVisiveis}>
            {todosVisiveisMarcados ? 'Desmarcar estes' : 'Marcar estes'}
          </button>
        )}
      </div>

      <ul className="equip-pick">
        <AnimatePresence initial={false} mode="popLayout">
          {visiveis.map((i) => {
            const on = selecionados.includes(i.id)
            return (
              <motion.li
                key={i.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              >
                <button type="button" className={on ? 'pick pick-on' : 'pick'} aria-pressed={on} onClick={() => alternar(i.id)}>
                  <motion.span className="pick-box" animate={{ scale: on ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.25 }}>
                    {on && <Check size={16} strokeWidth={3} />}
                  </motion.span>
                  <span className="pick-text">
                    <strong>
                      {i.id} <span className="pick-type">{i.tipo}</span>
                    </strong>
                    <span>{ondeFica(i)}</span>
                  </span>
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>

      {visiveis.length === 0 && (
        <p className="picker-empty">
          Nada encontrado com esses filtros.{' '}
          <button type="button" className="link-btn" onClick={limpar}>
            Limpar filtros
          </button>
        </p>
      )}
    </div>
  )
}

// Pílula de filtro com o seletor nativo por cima: no celular abre a roda de opções do sistema
function Filtro({ rotulo, valor, opcoes, onChange }) {
  return (
    <label className={valor ? 'filter filter-on' : 'filter'}>
      <span>{valor || rotulo}</span>
      <ChevronDown size={14} aria-hidden />
      <select value={valor} onChange={(e) => onChange(e.target.value)} aria-label={rotulo}>
        <option value="">{`Qualquer ${rotulo.toLowerCase()}`}</option>
        {opcoes.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}
