import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ClipboardPen, FileUp, MapPin, Minus, Move, Pencil, Plus, Trash2, X } from 'lucide-react'
import TopBar from '../components/TopBar'
import FichaEquipamento from '../components/FichaEquipamento'
import { registrarOperacaoDe } from '../components/Operacoes'
import { corDoTipo } from '../lib/cores'
import BottomSheet from '../components/BottomSheet'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { andaresDe, ondeFica, ordenarAndares, posicionar, statusDe, useElementos } from '../lib/elementos-store'
import { usePlanta, usePlantasMeta } from '../lib/plantas'
import { enviarPlantaEPosicionar } from '../lib/planta-envio'
import { usePermissoes } from '../lib/cargos'

const STATUS = { ok: ['Em dia', 'pill-ok'], pendente: ['Atenção', 'pill-warn'], vencido: ['Vencido', 'pill-red'] }
const ZOOMS = [1, 1.5, 2, 3]

export default function Planta({ andar: andarInicial, colocar, foco }) {
  const { pode } = usePermissoes()
  const nav = useNav()
  const toast = useToast()
  const todos = useElementos()
  const meta = usePlantasMeta()
  const andares = ordenarAndares([...andaresDe(todos), ...Object.keys(meta)])
  const [andar, setAndar] = useState(andarInicial || andares[0])
  const planta = usePlanta(andar)
  const [zoom, setZoom] = useState(0)
  // `foco`: vindo do QR code, já abre a ficha do equipamento na planta
  const [aberto, setAberto] = useState(foco || null) // id do equipamento com a ficha aberta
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
              className={`planta-canvas${colocando ? ' placing-on' : ''}${naPlanta.length > 40 ? ` planta-cheia zoom-${zoom}` : ''}`}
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
          <FichaEquipamento
            el={sel}
            onRegistrarOperacao={
              pode('registrar')
                ? (op) => {
                    const el = sel
                    setAberto(null)
                    registrarOperacaoDe(nav, el, op)
                  }
                : undefined
            }
            onAbrirRegistro={(codigo) => {
              setAberto(null)
              nav.push('registroDetalhe', { codigo })
            }}
          >
            <div className="ficha-actions">
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setAberto(null)
                  nav.push('equipamentoForm', { id: sel.id })
                }}
              >
                <Pencil size={15} /> {pode('equipamentos') ? 'Editar' : 'Ver cadastro'}
              </button>
              {pode('equipamentos') && (
              <>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setAberto(null)
                  setColocando(sel.id)
                }}
              >
                <Move size={15} /> Mover
              </button>
              <button
                type="button"
                className="chip chip-danger"
                onClick={() => {
                  posicionar(sel.id, null)
                  setAberto(null)
                  toast(`${sel.id} saiu da planta. Continua cadastrado.`)
                }}
              >
                <Trash2 size={15} /> Tirar da planta
              </button>
              </>
              )}
            </div>
            {pode('registrar') && (
            <motion.button
              type="button"
              className="btn btn-primary"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setAberto(null)
                nav.push('registro', { equipamento: sel.id }, 'modal')
              }}
            >
              <ClipboardPen size={18} /> Fazer um registro
            </motion.button>
            )}
          </FichaEquipamento>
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
