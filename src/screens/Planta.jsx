import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ClipboardPen, FileUp, MapPin, Minus, Move, Pencil, Plus, Trash2, X } from 'lucide-react'
import TopBar from '../components/TopBar'
import BottomSheet from '../components/BottomSheet'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { andaresDe, diasAte, ondeFica, ordenarAndares, posicionar, statusDe, useElementos } from '../lib/elementos-store'
import { usePlanta, usePlantasMeta } from '../lib/plantas'
import { enviarPlantaEPosicionar } from '../lib/planta-envio'
import { etapaAtual, finalizado, useRegistros } from '../lib/registros-store'
import { formatarData } from '../data/mock'
import { RS, rotuloRS } from '../data/registros'

// Cor por tipo: segue a sinalização quando dá (extintor vermelho, rota verde...)
const CORES = {
  Extintor: '#d4241b',
  Hidrante: '#1f6fb2',
  Hidráulica: '#1f6fb2',
  'Iluminação de emergência': '#d99a00',
  Elétrica: '#d99a00',
  'Detector de fumaça': '#7a4fb5',
  'Detecção e alarme': '#7a4fb5',
  'Acionador manual': '#e06a00',
  Compartimentação: '#6b4e2e',
  Sinalização: '#138a4b',
}
const EXTRA = ['#0f766e', '#be185d', '#4d7c0f', '#9a3412', '#475569']

function corDoTipo(tipo) {
  if (CORES[tipo]) return CORES[tipo]
  let h = 0
  for (const c of tipo) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return EXTRA[h % EXTRA.length]
}

const STATUS = { ok: ['Em dia', 'pill-ok'], pendente: ['Atenção', 'pill-warn'], vencido: ['Vencido', 'pill-red'] }
const ZOOMS = [1, 1.5, 2, 3]

export default function Planta({ andar: andarInicial, colocar }) {
  const nav = useNav()
  const toast = useToast()
  const todos = useElementos()
  const meta = usePlantasMeta()
  const andares = ordenarAndares([...andaresDe(todos), ...Object.keys(meta)])
  const [andar, setAndar] = useState(andarInicial || andares[0])
  const planta = usePlanta(andar)
  const [zoom, setZoom] = useState(0)
  const [aberto, setAberto] = useState(null) // id do equipamento com a ficha aberta
  const [colocando, setColocando] = useState(colocar || null)
  const [escolher, setEscolher] = useState(false)
  const imgRef = useRef(null)

  const doAndar = todos.filter((e) => e.andar === andar)
  const naPlanta = doAndar.filter((e) => e.planta)
  const foraDaPlanta = doAndar.filter((e) => !e.planta)
  const tipos = [...new Set(naPlanta.map((e) => e.tipo))]
  const sel = aberto && todos.find((e) => e.id === aberto)

  function tocarPlanta(ev) {
    if (!colocando) return
    const r = imgRef.current.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width))
    const y = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))
    posicionar(colocando, { x, y })
    navigator.vibrate?.(25)
    toast(`${colocando} marcado na planta.`)
    setColocando(null)
  }

  return (
    <div className="screen planta">
      <TopBar title="Planta baixa" />

      <div className="label-row" role="group" aria-label="Andar">
        {andares.map((a) => (
          <button
            key={a}
            type="button"
            className={andar === a ? 'chip chip-on' : 'chip'}
            aria-pressed={andar === a}
            onClick={() => {
              setAndar(a)
              setColocando(null)
              setZoom(0)
            }}
          >
            {a}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {colocando && (
          <motion.div
            className="placing"
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -10, height: 0 }}
          >
            <div className="placing-inner">
              <MapPin size={18} />
              <span>
                Toque na planta onde fica o <strong>{colocando}</strong>
              </span>
              <button type="button" className="icon-btn" aria-label="Cancelar" onClick={() => setColocando(null)}>
                <X size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {planta.origem === 'nenhuma' ? (
        <SemPlanta andar={andar} />
      ) : (
        <div className="planta-wrap">
          <div className="planta-view">
            <motion.div
              className={colocando ? 'planta-canvas placing-on' : 'planta-canvas'}
              animate={{ width: `${ZOOMS[zoom] * 100}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 32 }}
              style={{ aspectRatio: `${planta.largura} / ${planta.altura}` }}
              onClick={tocarPlanta}
            >
              {planta.url && <img ref={imgRef} src={planta.url} alt={`Planta do ${andar}`} draggable={false} />}
              {naPlanta.map((e, i) => {
                const st = statusDe(e)
                return (
                  <motion.button
                    key={e.id}
                    type="button"
                    className={`pin pin-${e.categoria} pin-${st}${e.planta.x > 0.78 ? ' pin-esq' : ''}${aberto === e.id ? ' pin-on' : ''}${colocando === e.id ? ' pin-moving' : ''}`}
                    style={{ '--cor': corDoTipo(e.tipo) }}
                    initial={{ opacity: 0, left: `${e.planta.x * 100}%`, top: `${e.planta.y * 100}%` }}
                    animate={{ opacity: 1, left: `${e.planta.x * 100}%`, top: `${e.planta.y * 100}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26, delay: Math.min(i, 12) * 0.03 }}
                    onClick={(ev) => {
                      ev.stopPropagation()
                      if (!colocando) setAberto(e.id)
                    }}
                    aria-label={`${e.id}, ${e.tipo}, ${STATUS[st][0]}`}
                  >
                    {/* A escala anima por dentro: o botão guarda o ajuste que centraliza o ponto */}
                    <motion.span
                      className="pin-body"
                      initial={{ scale: 0 }}
                      animate={{ scale: aberto === e.id ? 1.25 : 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 18, delay: Math.min(i, 12) * 0.03 }}
                    >
                      <span className="pin-dot" />
                      <span className="pin-code">{e.id}</span>
                    </motion.span>
                  </motion.button>
                )
              })}
            </motion.div>
          </div>

          <div className="zoom-btns">
            <button type="button" className="icon-btn" aria-label="Diminuir zoom" disabled={zoom === 0} onClick={() => setZoom((z) => z - 1)}>
              <Minus size={20} />
            </button>
            <span>{Math.round(ZOOMS[zoom] * 100)}%</span>
            <button type="button" className="icon-btn" aria-label="Aumentar zoom" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => z + 1)}>
              <Plus size={20} />
            </button>
          </div>
        </div>
      )}

      <div className="planta-bottom">
        {planta.origem === 'exemplo' && <p className="panel-muted">Planta de exemplo. Envie a planta real em Equipamentos.</p>}

        {tipos.length > 0 && (
          <ul className="legend legend-tipos" aria-label="Legenda">
            {tipos.map((t) => (
              <li key={t}>
                <span className="legend-swatch" style={{ background: corDoTipo(t), borderRadius: '50%' }} />
                {t}
              </li>
            ))}
            <li>
              <span className="legend-swatch legend-vencido" />
              Manutenção vencida
            </li>
          </ul>
        )}

        <button type="button" className="btn btn-ghost" onClick={() => setEscolher(true)} disabled={planta.origem === 'nenhuma'}>
          <Plus size={18} /> Adicionar equipamento à planta
          {foraDaPlanta.length > 0 && <span className="chip-n"> {foraDaPlanta.length} fora</span>}
        </button>
      </div>

      {/* Ficha do equipamento com histórico */}
      <BottomSheet open={!!sel} onClose={() => setAberto(null)} label="Equipamento na planta">
        {sel && (
          <FichaPlanta
            el={sel}
            onEditar={() => {
              setAberto(null)
              nav.push('equipamentoForm', { id: sel.id })
            }}
            onMover={() => {
              setAberto(null)
              setColocando(sel.id)
            }}
            onRemover={() => {
              posicionar(sel.id, null)
              setAberto(null)
              toast(`${sel.id} saiu da planta. Continua cadastrado.`)
            }}
            onRegistro={() => {
              setAberto(null)
              nav.push('registro', { equipamento: sel.id }, 'modal')
            }}
            onAbrirRegistro={(codigo) => {
              setAberto(null)
              nav.push('registroDetalhe', { codigo })
            }}
          />
        )}
      </BottomSheet>

      {/* Escolher o que adicionar ou mover */}
      <BottomSheet open={escolher} onClose={() => setEscolher(false)} label="Adicionar à planta">
        <div className="sheet-list">
          <h2 className="display sheet-title">Adicionar ao {andar}</h2>
          {foraDaPlanta.length === 0 && <p className="panel-muted">Todos os itens deste andar já estão na planta. Para mover um, toque nele.</p>}
          <ul className="equip-pick">
            {foraDaPlanta.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  className="pick"
                  onClick={() => {
                    setEscolher(false)
                    setColocando(e.id)
                  }}
                >
                  <span className="pin-dot pin-dot-static" style={{ '--cor': corDoTipo(e.tipo) }} />
                  <span className="pick-text">
                    <strong>
                      {e.id} <span className="pick-type">{e.tipo}</span>
                    </strong>
                    <span>{ondeFica(e)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setEscolher(false)
              nav.push('equipamentoForm', {})
            }}
          >
            <Plus size={18} /> Cadastrar um novo
          </button>
        </div>
      </BottomSheet>
    </div>
  )
}

function SemPlanta({ andar }) {
  const toast = useToast()
  const input = useRef(null)
  const [enviando, setEnviando] = useState(false)
  return (
    <div className="reg-empty">
      <p>O {andar} ainda não tem planta.</p>
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/*"
        className="sr-only"
        aria-label={`Arquivo da planta do ${andar}`}
        onChange={async (e) => {
          const f = e.target.files[0]
          e.target.value = ''
          if (!f) return
          setEnviando(true)
          try {
            toast(await enviarPlantaEPosicionar(andar, f))
          } catch {
            toast('Não consegui ler esse arquivo. Envie um PDF ou uma imagem.', 'erro')
          } finally {
            setEnviando(false)
          }
        }}
      />
      <button type="button" className="btn btn-primary" onClick={() => input.current.click()} disabled={enviando}>
        {enviando ? <span className="spinner" /> : <FileUp size={18} />} Enviar planta (PDF ou imagem)
      </button>
    </div>
  )
}

function FichaPlanta({ el, onEditar, onMover, onRemover, onRegistro, onAbrirRegistro }) {
  const st = statusDe(el)
  const d = diasAte(el.proximaManutencao)
  const historico = useRegistros().filter((r) => r.itens.includes(el.id))

  return (
    <div className="equip">
      <div className="equip-head">
        <div>
          <p className="equip-type">
            <span className="pin-dot pin-dot-static" style={{ '--cor': corDoTipo(el.tipo) }} /> {el.tipo}
          </p>
          <h2 className="display equip-id">{el.id}</h2>
        </div>
        <span className={`pill ${STATUS[st][1]}`}>{STATUS[st][0]}</span>
      </div>
      <p className="equip-detail">{el.detalhe}</p>
      <dl className="equip-grid">
        <div>
          <dt>Local</dt>
          <dd>{ondeFica(el)}</dd>
        </div>
        <div>
          <dt>Última manutenção</dt>
          <dd>{el.ultimaInspecao ? formatarData(el.ultimaInspecao) : 'Sem registro'}</dd>
        </div>
        <div>
          <dt>Próxima manutenção</dt>
          <dd>
            {el.proximaManutencao ? formatarData(el.proximaManutencao) : 'Sem data'}
            {Number.isFinite(d) && ` (${d < 0 ? `venceu há ${-d} dias` : d === 0 ? 'hoje' : `em ${d} dias`})`}
          </dd>
        </div>
      </dl>

      <h3 className="section-title">Histórico de registros</h3>
      {historico.length === 0 ? (
        <p className="panel-muted">Nenhum registro com este item ainda.</p>
      ) : (
        <ul className="hist-mini">
          {historico.map((r) => (
            <li key={r.codigo}>
              <button type="button" onClick={() => onAbrirRegistro(r.codigo)}>
                <span className="rs-badge">{rotuloRS(r.rs)}</span>
                <span className="hist-mini-text">
                  <strong>{RS[r.rs].titulo}</strong>
                  <span>
                    {r.codigo}, {formatarData(r.criadoEm.slice(0, 10))}
                  </span>
                </span>
                <span className={`stage-pill stage-${finalizado(r) ? 'fim' : etapaAtual(r).id}`}>{finalizado(r) ? 'Finalizado' : etapaAtual(r).nome}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="ficha-actions">
        <button type="button" className="chip" onClick={onEditar}>
          <Pencil size={15} /> Editar
        </button>
        <button type="button" className="chip" onClick={onMover}>
          <Move size={15} /> Mover
        </button>
        <button type="button" className="chip chip-danger" onClick={onRemover}>
          <Trash2 size={15} /> Tirar da planta
        </button>
      </div>
      <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={onRegistro}>
        <ClipboardPen size={18} /> Fazer um registro
      </motion.button>
    </div>
  )
}
