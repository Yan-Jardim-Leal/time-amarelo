import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, FileText, Paperclip, Plus, Trash2, X } from 'lucide-react'
import SignaturePad from './SignaturePad'
import { MOEDA, hoje } from '../data/registros'
import { salvarFoto, useFoto } from '../lib/fotos'
import { infoAnexo, salvarAnexo } from '../lib/anexos'
import { acharItem, todosElementos } from '../lib/elementos-store'
import { RESULTADOS, periodo } from '../data/operacoes'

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

  if (campo.tipo === 'operacao') {
    return <OperacaoField id={id} campo={campo} rotulo={rotulo} erro={erro} value={value} onChange={onChange} />
  }

  if (campo.tipo === 'naoConformidades') {
    return <NaoConformidadesField campo={campo} value={value || []} onChange={onChange} />
  }

  if (campo.tipo === 'resultados') {
    return <ResultadosField campo={campo} rotulo={rotulo} value={value || {}} onChange={onChange} />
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

// Miniatura de uma foto anexada (ou o ícone do documento)
function AnexoIcone({ anexo }) {
  const a = infoAnexo(anexo)
  const url = useFoto(a.tipo === 'foto' ? a.id : null)
  if (a.tipo === 'foto') return <span className="file-thumb">{url ? <img src={url} alt="" /> : <span className="spinner spinner-sm" />}</span>
  return <span className="file-thumb file-thumb-doc">{a.tipo === 'arq' ? <FileText size={16} /> : <Paperclip size={16} />}</span>
}

// Os anexos guardam o arquivo de verdade: as fotos (ex.: do relatório da empresa) entram nos PDFs
// exportados e os documentos originais seguem no ZIP.
function FilesField({ id, campo, value, onChange }) {
  const input = useRef(null)
  const [carregando, setCarregando] = useState(0)

  async function escolher(e) {
    const arquivos = [...e.target.files]
    e.target.value = ''
    setCarregando(arquivos.length)
    const novos = []
    for (const f of arquivos) {
      try {
        novos.push(await salvarAnexo(f))
      } catch {
        // sem espaço ou arquivo ilegível: segue com os outros
      }
    }
    setCarregando(0)
    if (novos.length) onChange([...value, ...novos])
  }

  return (
    <div className="field">
      <span className="field-label">{campo.rotulo}</span>
      <AnimatePresence initial={false}>
        {value.map((anexo) => {
          const nome = infoAnexo(anexo).nome
          return (
            <motion.div key={anexo} className="file-row" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <AnexoIcone anexo={anexo} />
              <span className="file-name">{nome}</span>
              <button type="button" className="icon-btn" aria-label={`Remover ${nome}`} onClick={() => onChange(value.filter((n) => n !== anexo))}>
                <X size={18} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
      {carregando > 0 && (
        <div className="file-row">
          <span className="file-thumb file-thumb-doc">
            <span className="spinner spinner-sm" />
          </span>
          <span className="file-name">Guardando {carregando === 1 ? 'o arquivo' : `${carregando} arquivos`}</span>
        </div>
      )}
      <input id={id} ref={input} type="file" multiple accept="image/*,application/pdf" className="sr-only" onChange={escolher} />
      <button type="button" className="photo-btn" onClick={() => input.current.click()}>
        <Paperclip size={20} /> Anexar documento ou foto
      </button>
    </div>
  )
}

/* ---------- Operação feita (RS 4 e RS 5) ---------- */

// As operações dos itens escolhidos viram opções; a que todos têm vem primeiro.
// "Outra" cobre o que não é periódico (uma reparação, por exemplo) e não muda nenhuma data.
function OperacaoField({ id, campo, rotulo, erro, value, onChange }) {
  const itens = (campo.itens || []).map(acharItem).filter(Boolean)
  const porNome = new Map()
  for (const it of itens)
    for (const o of it.operacoes || []) {
      const atual = porNome.get(o.nome) || { nome: o.nome, n: 0, periodicidade: o.periodicidade }
      porNome.set(o.nome, { ...atual, n: atual.n + 1 })
    }
  const opcoes = [...porNome.values()].sort((a, b) => b.n - a.n || a.periodicidade - b.periodicidade)
  const [outra, setOutra] = useState(!!value && !porNome.has(value))
  const escolhida = porNome.get(value)
  const total = itens.length

  let nota = ''
  if (outra) nota = 'Fica no histórico dos itens sem mudar as datas das operações.'
  else if (escolhida && escolhida.n < total)
    nota = `Só ${escolhida.n} de ${total} itens têm esta operação. Nos outros, fica no histórico sem mudar datas.`
  else if (escolhida) nota = `Ao registrar a intervenção, a próxima data passa a contar desse dia (${periodo(escolhida.periodicidade)}).`

  return (
    <fieldset className={erro ? 'field field-erro op-escolha' : 'field op-escolha'}>
      <legend className="field-label">{rotulo}</legend>
      <div className="chips">
        {opcoes.map((o) => {
          const on = !outra && value === o.nome
          return (
            <motion.button
              key={o.nome}
              type="button"
              className={on ? 'chip chip-on' : 'chip'}
              aria-pressed={on}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setOutra(false)
                onChange(o.nome)
              }}
            >
              {o.nome}
              {total > 1 && o.n < total && <span className="chip-n">{o.n} de {total}</span>}
            </motion.button>
          )
        })}
        <motion.button
          type="button"
          className={outra ? 'chip chip-on' : 'chip'}
          aria-pressed={outra}
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            setOutra(true)
            if (porNome.has(value)) onChange('')
          }}
        >
          Outra
        </motion.button>
      </div>
      <AnimatePresence initial={false}>
        {outra && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="collapse">
            <input
              id={id}
              className="input"
              aria-label="Qual operação"
              placeholder="Ex.: Troca do manómetro"
              value={value ?? ''}
              onChange={(e) => onChange(e.target.value)}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false} mode="wait">
        {nota && (
          <motion.p key={nota} className="field-note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22 }}>
            {nota}
          </motion.p>
        )}
      </AnimatePresence>
    </fieldset>
  )
}

/* ---------- Resultado de cada item (RS 4 e RS 5) ---------- */

function ResultadosField({ campo, rotulo, value, onChange }) {
  const ids = campo.itens || []
  const todosConformes = ids.every((id) => value[id] === 'Conforme')
  return (
    <fieldset className="field">
      <legend className="field-label">{rotulo}</legend>
      <ul className="resultados">
        {ids.map((id) => {
          const it = acharItem(id)
          return (
            <li key={id} className="resultado">
              <span className="resultado-item">
                <strong>{id}</strong>
                {it && <span>{it.tipo}</span>}
              </span>
              <div className="chips" role="group" aria-label={`Resultado de ${id}`}>
                {RESULTADOS.map((r) => {
                  const on = value[id] === r.valor
                  return (
                    <motion.button
                      key={r.valor}
                      type="button"
                      className={on ? `chip chip-on res-${r.classe}` : 'chip'}
                      aria-pressed={on}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => onChange({ ...value, [id]: r.valor })}
                    >
                      {r.valor}
                    </motion.button>
                  )
                })}
              </div>
              {value[id] === 'Não conforme' && (
                <p className="resultado-nota">Registre também a anomalia ({it?.categoria === 'instalacao' ? 'RS 2' : 'RS 3'}) para acompanhar a correção.</p>
              )}
            </li>
          )
        })}
      </ul>
      {ids.length > 2 && !todosConformes && (
        <button type="button" className="link-btn link-left resultados-todos" onClick={() => onChange(Object.fromEntries(ids.map((id) => [id, 'Conforme'])))}>
          Marcar todos como conforme
        </button>
      )}
    </fieldset>
  )
}

/* ---------- Não conformidades do relatório de inspeção (RS 1) ---------- */

const IMPACTOS = ['Baixo', 'Médio', 'Alto']

// Cada linha vira uma anomalia com o prazo do relatório quando a etapa é salva (DL 220/2008, art. 19.º, n.º 7)
function NaoConformidadesField({ campo, value, onChange }) {
  const codigos = todosElementos().map((e) => e.id)
  const mudar = (i, k, v) => onChange(value.map((n, j) => (j === i ? { ...n, [k]: v } : n)))
  return (
    <fieldset className="field">
      <legend className="field-label">{campo.rotulo}</legend>
      <p className="field-note nc-nota">Cada uma vira uma anomalia com o prazo fixado no relatório.</p>
      <datalist id="nc-codigos">
        {codigos.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <AnimatePresence initial={false}>
        {value.map((n, i) => (
          <motion.div key={i} className="nc" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="nc-topo">
              <strong>{i + 1}.ª não conformidade</strong>
              <button type="button" className="icon-btn" aria-label={`Remover a ${i + 1}.ª não conformidade`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 size={16} />
              </button>
            </div>
            <textarea className="input" rows={2} aria-label="O que está em falta" placeholder="Ex.: porta corta-fogo da escada B não fecha sozinha" value={n.descricao || ''} onChange={(e) => mudar(i, 'descricao', e.target.value)} />
            <div className="nc-linha">
              <input className="input" list="nc-codigos" aria-label="Equipamento ou instalação (opcional)" placeholder="Código (opcional)" value={n.item || ''} onChange={(e) => mudar(i, 'item', e.target.value.toUpperCase())} />
              <input className="input" type="date" aria-label="Prazo para regularizar" min={hoje()} value={n.prazo || ''} onChange={(e) => mudar(i, 'prazo', e.target.value)} />
            </div>
            <div className="chips" role="group" aria-label="Impacto">
              {IMPACTOS.map((x) => (
                <button key={x} type="button" className={(n.impacto || 'Médio') === x ? 'chip chip-on' : 'chip'} aria-pressed={(n.impacto || 'Médio') === x} onClick={() => mudar(i, 'impacto', x)}>
                  {x}
                </button>
              ))}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <button type="button" className="photo-btn" onClick={() => onChange([...value, { descricao: '', item: '', prazo: somarDias(30), impacto: 'Médio' }])}>
        <Plus size={20} /> {value.length ? 'Outra não conformidade' : 'Adicionar não conformidade'}
      </button>
    </fieldset>
  )
}
