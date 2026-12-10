import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, X } from 'lucide-react'
import { iniciais, perfis, primeiroNome } from '../data/mock'

export function rotuloDias(d) {
  if (d % 30 === 0 && d >= 30) return d === 30 ? '1 mês' : `${d / 30} meses`
  return d === 1 ? '1 dia' : `${d} dias`
}

/** Lista editável de quantos dias antes do vencimento avisar. */
export function AlertasEditor({ dias, onChange }) {
  const [novo, setNovo] = useState('')
  const ordenados = [...dias].sort((a, b) => b - a)

  function adicionar() {
    const n = Math.round(Number(novo))
    if (n > 0 && !dias.includes(n)) onChange([...dias, n])
    setNovo('')
  }

  return (
    <div className="alert-edit">
      <div className="chips">
        <AnimatePresence initial={false} mode="popLayout">
          {ordenados.map((d) => (
            <motion.span
              key={d}
              layout
              className="chip chip-on alert-chip"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              {rotuloDias(d)} antes
              <button type="button" aria-label={`Tirar o aviso de ${rotuloDias(d)} antes`} onClick={() => onChange(dias.filter((x) => x !== d))}>
                <X size={14} />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        {dias.length === 0 && <span className="panel-muted">Nenhum aviso antes do vencimento.</span>}
      </div>
      <div className="alert-add">
        <input
          className="input"
          type="number"
          min="1"
          inputMode="numeric"
          placeholder="Outro: dias antes"
          aria-label="Dias antes do vencimento"
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && adicionar()}
        />
        <button type="button" className="chip" onClick={adicionar} disabled={!novo}>
          <Plus size={15} /> Adicionar
        </button>
      </div>
    </div>
  )
}

/** Escolha múltipla de perfis (responsáveis). */
export function PerfisChips({ selecionados, onChange }) {
  return (
    <div className="chips">
      {perfis.map((p) => {
        const on = selecionados.includes(p.nome)
        return (
          <motion.button
            key={p.nome}
            type="button"
            className={on ? 'chip chip-on person-chip' : 'chip person-chip'}
            aria-pressed={on}
            whileTap={{ scale: 0.94 }}
            onClick={() => onChange(on ? selecionados.filter((n) => n !== p.nome) : [...selecionados, p.nome])}
          >
            <span className="avatar avatar-sm" aria-hidden>
              {iniciais(p.nome)}
            </span>
            {primeiroNome(p.nome)}
          </motion.button>
        )
      })}
    </div>
  )
}
