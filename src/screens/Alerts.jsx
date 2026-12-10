import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { ChevronDown, MapPin } from 'lucide-react'
import TopBar from '../components/TopBar'
import { avisos } from '../data/mock'
import { pendenciasDe, useElementos } from '../lib/elementos-store'
import { pendenciasDePrazos, usePrazos } from '../lib/prazos'


const LISTA = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } }
const ITEM = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 30 } },
}

export default function Alerts({ aba: abaInicial = 'pendencias' }) {
  // Prazos legais (próximo simulacro, inspeção regular...) entram junto com as manutenções
  const prazosLegais = usePrazos()
  const pendencias = [...pendenciasDePrazos(prazosLegais), ...pendenciasDe(useElementos())]
  const ABAS = [
    { id: 'pendencias', nome: 'Pendências', itens: pendencias },
    { id: 'avisos', nome: 'Avisos', itens: avisos },
  ]
  const [aba, setAba] = useState(abaInicial)
  const [aberto, setAberto] = useState(null)
  const atual = ABAS.find((a) => a.id === aba)

  return (
    <div className="screen alerts">
      <TopBar title="Avisos e pendências" />

      {/* Controle segmentado: a pílula desliza entre as opções (UISegmentedControl) */}
      <div className="segmented" role="tablist">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            className="seg-btn"
            onClick={() => {
              setAba(a.id)
              setAberto(null)
            }}
          >
            {aba === a.id && (
              <motion.span
                layoutId="seg-pill"
                className="seg-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 36 }}
              />
            )}
            <span className="seg-label">
              {a.nome} <span className="seg-count">{a.itens.length}</span>
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ul
          key={aba}
          className="feed"
          variants={LISTA}
          initial="hidden"
          animate="show"
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
        >
          <LayoutGroup>
            {atual.itens.map((item) => {
              const isOpen = aberto === item.id
              return (
                <motion.li
                  key={item.id}
                  layout
                  variants={ITEM}
                  className={`feed-item nivel-${item.nivel || 'aviso'}`}
                  transition={{ layout: { type: 'spring', stiffness: 400, damping: 36 } }}
                >
                  <button
                    type="button"
                    className="feed-btn"
                    aria-expanded={isOpen}
                    onClick={() => setAberto(isOpen ? null : item.id)}
                  >
                    <motion.span layout="position" className="feed-main">
                      <strong>{item.titulo}</strong>
                      <span className="feed-meta">{item.prazo || item.data}</span>
                    </motion.span>
                    <motion.span
                      layout="position"
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      className="feed-chevron"
                    >
                      <ChevronDown size={20} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        className="feed-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 38 }}
                      >
                        <div className="feed-body-inner">
                          {item.local && (
                            <p className="feed-local">
                              <MapPin size={16} /> {item.local}
                            </p>
                          )}
                          <p>{item.descricao}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              )
            })}
          </LayoutGroup>
        </motion.ul>
      </AnimatePresence>
    </div>
  )
}
