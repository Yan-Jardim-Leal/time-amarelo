import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, Paperclip, X } from 'lucide-react'
import SignaturePad from './SignaturePad'
import { MOEDA, hoje } from '../data/registros'
import { salvarFoto, useFoto } from '../lib/fotos'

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

  if (campo.tipo === 'secao') {
    return <h4 className="form-secao">{campo.rotulo}</h4>
  }

  if (campo.tipo === 'checklist') {
    return <Checklist campo={campo} value={value || {}} onChange={onChange} />
  }

  if (campo.tipo === 'signature') {
    return (
      <div className="field">
        <label htmlFor={id}>{rotulo}</label>
        <SignaturePad id={id} value={value} onChange={onChange} />
      </div>
    )
  }

  if (campo.tipo === 'fotos') {
    return <FotosField id={id} campo={campo} rotulo={rotulo} erro={erro} value={value || []} onChange={onChange} />
  }

  if (campo.tipo === 'prazo') {
    return (
      <div className={erro ? 'field field-erro' : 'field'}>
        <label htmlFor={id}>{rotulo}</label>
        <input id={id} className="input" type="date" min={hoje()} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        <div className="chips">
          {[7, 15, 30].map((n) => {
            const data = somarDias(n)
            return (
              <button key={n} type="button" className={value === data ? 'chip chip-on' : 'chip'} aria-pressed={value === data} onClick={() => onChange(data)}>
                Em {n} dias
              </button>
            )
          })}
        </div>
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
  else if (campo.tipo === 'time') controle = <input {...comum} type="time" />
  else if (campo.tipo === 'minutos')
    controle = (
      <div className="unit">
        <input {...comum} type="number" min="0" inputMode="numeric" placeholder="0" />
        <span aria-hidden>min</span>
      </div>
    )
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

const RESPOSTAS = [
  ['sim', 'Sim'],
  ['nao', 'Não'],
  ['na', 'N/A'],
]

// Perguntas de sim ou não; quando a resposta é "não", abre espaço para dizer o que aconteceu
function Checklist({ campo, value, onChange }) {
  const respondidas = campo.perguntas.filter((q) => value[q]?.r).length
  return (
    <fieldset className="field checklist">
      <legend className="field-label">
        {campo.rotulo} <span className="req">{respondidas} de {campo.perguntas.length}</span>
      </legend>
      {campo.perguntas.map((q) => {
        const v = value[q] || {}
        return (
          <div key={q} className="check-q">
            <p>{q}</p>
            <div className="check-opts" role="radiogroup" aria-label={q}>
              {RESPOSTAS.map(([id, nome]) => (
                <motion.button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={v.r === id}
                  className={`check-opt check-${id}${v.r === id ? ' on' : ''}`}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onChange({ ...value, [q]: { ...v, r: v.r === id ? undefined : id } })}
                >
                  {nome}
                </motion.button>
              ))}
            </div>
            <AnimatePresence initial={false}>
              {v.r === 'nao' && (
                <motion.input
                  className="input check-obs"
                  placeholder="O que aconteceu?"
                  aria-label={`${q} O que aconteceu?`}
                  value={v.obs || ''}
                  onChange={(e) => onChange({ ...value, [q]: { ...v, obs: e.target.value } })}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                />
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </fieldset>
  )
}

function somarDias(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function FotoThumb({ id, onRemover }) {
  const url = useFoto(id)
  return (
    <motion.div className="foto" layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
      {url ? <img src={url} alt="Foto anexada" /> : <span className="spinner spinner-sm" />}
      {onRemover && (
        <button type="button" className="foto-x" aria-label="Remover foto" onClick={onRemover}>
          <X size={14} />
        </button>
      )}
    </motion.div>
  )
}

function FotosField({ id, campo, rotulo, erro, value, onChange }) {
  const input = useRef(null)
  const [carregando, setCarregando] = useState(0)

  async function escolher(e) {
    const arquivos = [...e.target.files]
    e.target.value = ''
    setCarregando(arquivos.length)
    const ids = []
    for (const f of arquivos) {
      try {
        ids.push(await salvarFoto(f))
      } catch {
        // arquivo que não é imagem: ignora
      }
    }
    setCarregando(0)
    if (ids.length) onChange([...value, ...ids])
  }

  return (
    <div className={erro ? 'field field-erro' : 'field'}>
      <span className="field-label">{rotulo}</span>
      {(value.length > 0 || carregando > 0) && (
        <div className="fotos">
          <AnimatePresence initial={false}>
            {value.map((f) => (
              <FotoThumb key={f} id={f} onRemover={() => onChange(value.filter((x) => x !== f))} />
            ))}
          </AnimatePresence>
          {carregando > 0 && (
            <div className="foto">
              <span className="spinner spinner-sm" />
            </div>
          )}
        </div>
      )}
      <input id={id} ref={input} type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={escolher} aria-label={campo.rotulo} />
      <button type="button" className="photo-btn" onClick={() => input.current.click()}>
        <Camera size={20} /> {value.length ? 'Adicionar outra foto' : 'Tirar ou escolher foto'}
      </button>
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
