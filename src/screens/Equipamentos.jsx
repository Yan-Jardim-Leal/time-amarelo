import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, FileSpreadsheet, FileUp, Map as MapIcon, Plus, Search, Trash2 } from 'lucide-react'
import TopBar from '../components/TopBar'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { andaresDe, diasAte, ondeFica, ordenarAndares, statusDe, useElementos } from '../lib/elementos-store'
import { removerPlanta, usePlanta, usePlantasMeta } from '../lib/plantas'
import { enviarPlantaEPosicionar } from '../lib/planta-envio'
import { formatarData } from '../data/mock'
import { quantitativoPorTipo } from '../lib/quantitativo'

const STATUS = {
  ok: ['Em dia', 'pill-ok'],
  pendente: ['Atenção', 'pill-warn'],
  vencido: ['Vencido', 'pill-red'],
}

export default function Equipamentos() {
  const nav = useNav()
  const todos = useElementos()
  const [aba, setAba] = useState('equipamento')
  const [busca, setBusca] = useState('')
  const [andar, setAndar] = useState('')

  const daAba = todos.filter((e) => e.categoria === aba)
  const andares = andaresDe(daAba)
  const termo = busca.trim().toUpperCase()
  const lista = daAba
    .filter(
      (e) =>
        (!andar || e.andar === andar) &&
        (!termo || e.id.toUpperCase().includes(termo) || e.tipo.toUpperCase().includes(termo) || e.local.toUpperCase().includes(termo)),
    )
    .sort((a, b) => a.id.localeCompare(b.id))

  return (
    <div className="screen equipamentos">
      <TopBar
        title="Equipamentos"
        right={
          <button type="button" className="icon-btn" aria-label="Cadastrar novo" onClick={() => nav.push('equipamentoForm', { categoria: aba })}>
            <Plus size={24} />
          </button>
        }
      />

      <div className="segmented" role="tablist">
        {[
          ['equipamento', 'Equipamentos'],
          ['instalacao', 'Instalações'],
        ].map(([id, nome]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={aba === id}
            className="seg-btn"
            onClick={() => {
              setAba(id)
              setAndar('')
            }}
          >
            {aba === id && <motion.span layoutId="eq-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
            <span className="seg-label">
              {nome} <span className="seg-count">{todos.filter((e) => e.categoria === id).length}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="eq-tools">
        <Quantitativo lista={daAba} andares={andares} />
        {aba === 'equipamento' && (
          <button type="button" className="btn btn-ghost" onClick={() => nav.push('importarQuantitativo')}>
            <FileSpreadsheet size={18} /> Importar quantitativo de um PDF
          </button>
        )}
        <div className="picker-search">
          <Search size={18} aria-hidden />
          <input className="input" placeholder="Buscar por código, tipo ou local" aria-label="Buscar" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div className="label-row label-row-flush" role="group" aria-label="Filtrar por andar">
          {['', ...andares].map((a) => (
            <button key={a || 'todos'} type="button" className={andar === a ? 'chip chip-on' : 'chip'} aria-pressed={andar === a} onClick={() => setAndar(a)}>
              {a || 'Todos os andares'}
            </button>
          ))}
        </div>
      </div>

      <ul className="eq-list">
        <AnimatePresence initial={false} mode="popLayout">
          {lista.map((e) => {
            const st = statusDe(e)
            const d = diasAte(e.proximaManutencao)
            return (
              <motion.li
                key={e.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
              >
                <button type="button" className="eq-row" onClick={() => nav.push('equipamentoForm', { id: e.id })}>
                  <span className="eq-main">
                    <strong>
                      {e.id} <span className="pick-type">{e.tipo}</span>
                    </strong>
                    <span>{ondeFica(e)}</span>
                    <span className="eq-next">
                      {e.proximaManutencao
                        ? `Manutenção ${d < 0 ? 'venceu' : 'em'} ${formatarData(e.proximaManutencao)}${e.planta ? '' : ', fora da planta'}`
                        : 'Sem data de manutenção'}
                    </span>
                  </span>
                  <span className={`pill ${STATUS[st][1]}`}>{STATUS[st][0]}</span>
                  <ChevronRight size={18} className="eq-chev" />
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {lista.length === 0 && <p className="reg-empty">Nada encontrado.</p>}

      <Plantas andaresElementos={andaresDe(todos)} />
    </div>
  )
}

/* ---------- Quantitativo: quantos de cada tipo, por andar ---------- */

function Quantitativo({ lista, andares }) {
  const porTipo = quantitativoPorTipo(lista)
  const max = porTipo[0]?.[1] || 1
  return (
    <details className="mov-box quant-box">
      <summary className="section-title">
        Quantitativo: {lista.length} em {porTipo.length} {porTipo.length === 1 ? 'tipo' : 'tipos'}
      </summary>
      <table className="quant-table">
        <thead>
          <tr>
            <th scope="col">Tipo</th>
            {andares.map((a) => (
              <th key={a} scope="col">
                {a.replace(' andar', '')}
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {porTipo.map(([tipo, n]) => (
            <tr key={tipo}>
              <th scope="row">
                {tipo}
                <span className="quant-bar" style={{ width: `${(n / max) * 100}%` }} />
              </th>
              {andares.map((a) => (
                <td key={a}>{lista.filter((e) => e.tipo === tipo && e.andar === a).length || '–'}</td>
              ))}
              <td>
                <strong>{n}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

/* ---------- Plantas baixas por andar ---------- */

function Plantas({ andaresElementos }) {
  const meta = usePlantasMeta()
  const [outro, setOutro] = useState('')
  const andares = ordenarAndares([...andaresElementos, ...Object.keys(meta)])

  return (
    <section className="plantas">
      <h2 className="section-title">Plantas baixas</h2>
      <p className="panel-muted">Envie o PDF (ou uma imagem) da planta de cada andar. Do PDF, o app usa a primeira página.</p>
      <ul className="planta-list">
        {andares.map((a) => (
          <PlantaLinha key={a} andar={a} />
        ))}
      </ul>
      <div className="alert-add">
        <input className="input" placeholder="Outro andar, ex.: Subsolo" aria-label="Nome de outro andar" value={outro} onChange={(e) => setOutro(e.target.value)} />
        {outro.trim() && <EnviarBotao andar={outro.trim()} rotulo="Enviar planta" onFeito={() => setOutro('')} />}
      </div>
    </section>
  )
}

function PlantaLinha({ andar }) {
  const nav = useNav()
  const toast = useToast()
  const p = usePlanta(andar)
  return (
    <li className="planta-row">
      <button type="button" className="planta-thumb" onClick={() => nav.push('planta', { andar })} aria-label={`Abrir a planta do ${andar}`} disabled={!p.url}>
        {p.url ? <img src={p.url} alt="" /> : <MapIcon size={22} />}
      </button>
      <span className="planta-info">
        <strong>{andar}</strong>
        <span>{p.origem === 'enviada' ? p.nome : p.origem === 'exemplo' ? 'Usando a planta de exemplo' : 'Sem planta'}</span>
      </span>
      <EnviarBotao andar={andar} rotulo={p.origem === 'enviada' ? 'Trocar' : 'Enviar'} />
      {p.origem === 'enviada' && (
        <button
          type="button"
          className="icon-btn"
          aria-label={`Remover a planta do ${andar}`}
          onClick={async () => {
            await removerPlanta(andar)
            toast(`Planta do ${andar} removida.`)
          }}
        >
          <Trash2 size={18} />
        </button>
      )}
    </li>
  )
}

function EnviarBotao({ andar, rotulo, onFeito }) {
  const toast = useToast()
  const input = useRef(null)
  const [enviando, setEnviando] = useState(false)

  async function escolher(e) {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (!arquivo) return
    setEnviando(true)
    try {
      toast(await enviarPlantaEPosicionar(andar, arquivo))
      onFeito?.()
    } catch {
      toast('Não consegui ler esse arquivo. Envie um PDF ou uma imagem.', 'erro')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <input ref={input} type="file" accept="application/pdf,image/*" className="sr-only" onChange={escolher} aria-label={`Arquivo da planta do ${andar}`} />
      <button type="button" className="chip planta-send" onClick={() => input.current.click()} disabled={enviando}>
        {enviando ? <span className="spinner spinner-sm" /> : <FileUp size={15} />} {enviando ? 'Lendo' : rotulo}
      </button>
    </>
  )
}
