import { useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Paperclip, X } from 'lucide-react'
import SignaturePad from './SignaturePad'
import { MOEDA } from '../data/registros'

// Desenha um campo de formulário a partir da definição em src/data/registros.js
export default function FormField({ campo, value, onChange, erro, idBase }) {
  const id = `${idBase}-${campo.k}`
  const rotulo = (
    <>
      {campo.rotulo}
      {campo.obrigatorio && <span className="req"> (obrigatório)</span>}
    </>
  )

  if (campo.tipo === 'pessoa') {
    const v = value || {}
    return (
      <fieldset className="field">
        <legend className="field-label">{campo.rotulo}</legend>
        <div className="pessoa">
          {campo.partes.map((parte, i) => (
            <input
              key={parte}
              aria-label={`${campo.rotulo}: ${parte}`}
              className={i === 0 ? 'input pessoa-first' : 'input'}
              placeholder={parte}
              value={v[parte] || ''}
              onChange={(e) => onChange({ ...v, [parte]: e.target.value })}
            />
          ))}
        </div>
      </fieldset>
    )
  }

  if (campo.tipo === 'opcoes') {
    const nota = campo.opcoes.find((o) => o.valor === value)?.nota
    return (
      <fieldset className={erro ? 'field field-erro' : 'field'}>
        <legend className="field-label">{rotulo}</legend>
        <div className="chips">
          {campo.opcoes.map((o) => (
            <motion.button
              key={o.valor}
              type="button"
              className={value === o.valor ? 'chip chip-on' : 'chip'}
              aria-pressed={value === o.valor}
              whileTap={{ scale: 0.94 }}
              onClick={() => onChange(o.valor)}
            >
              {o.valor}
            </motion.button>
          ))}
        </div>
        <AnimatePresence initial={false} mode="wait">
          {nota && (
            <motion.p
              key={value}
              className="field-note"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
            >
              {nota}
            </motion.p>
          )}
        </AnimatePresence>
      </fieldset>
    )
  }

  if (campo.tipo === 'signature') {
    return (
      <div className="field">
        <label htmlFor={id}>{rotulo}</label>
        <SignaturePad id={id} value={value} onChange={onChange} />
      </div>
    )
  }

  if (campo.tipo === 'files') {
    return <FilesField id={id} campo={campo} value={value || []} onChange={onChange} />
  }

  const comum = {
    id,
    className: 'input',
    value: value ?? '',
    placeholder: campo.placeholder,
    onChange: (e) => onChange(e.target.value),
    'aria-invalid': erro || undefined,
  }

  let controle
  if (campo.tipo === 'textarea') controle = <textarea {...comum} rows={3} />
  else if (campo.tipo === 'date') controle = <input {...comum} type="date" />
  else if (campo.tipo === 'datetime') controle = <input {...comum} type="datetime-local" />
  else if (campo.tipo === 'number') controle = <input {...comum} type="number" min="0" inputMode="numeric" />
  else if (campo.tipo === 'money')
    controle = (
      <div className="money-row">
        <div className="money">
          <span aria-hidden>{MOEDA}</span>
          <input {...comum} type="number" min="0" step="0.01" inputMode="decimal" placeholder="0,00" />
        </div>
        <button
          type="button"
          className={value === '0' ? 'chip chip-on' : 'chip'}
          aria-pressed={value === '0'}
          onClick={() => onChange(value === '0' ? '' : '0')}
        >
          Sem custo
        </button>
      </div>
    )
  else controle = <input {...comum} type="text" />

  return (
    <div className={erro ? 'field field-erro' : 'field'}>
      <label htmlFor={id}>{rotulo}</label>
      {controle}
    </div>
  )
}

function FilesField({ id, campo, value, onChange }) {
  const input = useRef(null)
  return (
    <div className="field">
      <span className="field-label">{campo.rotulo}</span>
      <AnimatePresence initial={false}>
        {value.map((nome) => (
          <motion.div
            key={nome}
            className="file-row"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Paperclip size={16} />
            <span className="file-name">{nome}</span>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Remover ${nome}`}
              onClick={() => onChange(value.filter((n) => n !== nome))}
            >
              <X size={18} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
      <input
        id={id}
        ref={input}
        type="file"
        multiple
        accept="image/*,application/pdf"
        className="sr-only"
        onChange={(e) => {
          const novos = [...e.target.files].map((f) => f.name).filter((n) => !value.includes(n))
          onChange([...value, ...novos])
          e.target.value = ''
        }}
      />
      <button type="button" className="photo-btn" onClick={() => input.current.click()}>
        <Paperclip size={20} /> Anexar documento ou foto
      </button>
    </div>
  )
}
