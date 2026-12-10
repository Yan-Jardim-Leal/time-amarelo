import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BellRing, Check, Flame, QrCode } from 'lucide-react'

const PASSOS = [
  {
    titulo: 'Escaneie o equipamento',
    texto:
      'Cada extintor, hidrante e luz de emergência tem um QR code. Aponte a câmera para ver o histórico e registrar a inspeção.',
    Ilustracao: IlustracaoQR,
  },
  {
    titulo: 'Fique em dia com as pendências',
    texto:
      'Recargas perto de vencer e inspeções atrasadas aparecem primeiro, com o local exato de cada equipamento.',
    Ilustracao: IlustracaoLista,
  },
  {
    titulo: 'Registre qualquer ocorrência',
    texto:
      'Viu um extintor danificado ou uma rota de fuga obstruída? Registre na hora e a equipe responsável é avisada.',
    Ilustracao: IlustracaoAlerta,
  },
]

const SLIDE = {
  enter: (dir) => ({ x: dir > 0 ? '100%' : '-100%', opacity: 0.4 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? '-40%' : '40%', opacity: 0 }),
}

export default function Tutorial({ onDone }) {
  const [[passo, dir], setPasso] = useState([0, 0])
  const ultimo = passo === PASSOS.length - 1
  const { titulo, texto, Ilustracao } = PASSOS[passo]

  function ir(novo) {
    if (novo < 0 || novo >= PASSOS.length) return
    setPasso([novo, novo > passo ? 1 : -1])
  }

  return (
    <motion.div
      className="phase tutorial"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.25 } }}
      transition={{ type: 'spring', stiffness: 220, damping: 28 }}
    >
      <div className="tutorial-top">
        <span className="tutorial-count">
          {passo + 1} de {PASSOS.length}
        </span>
        <button type="button" className="link-btn" onClick={onDone}>
          Pular
        </button>
      </div>

      <div className="tutorial-stage">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={passo}
            className="tutorial-slide"
            custom={dir}
            variants={SLIDE}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.45 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70 || info.velocity.x < -500) ir(passo + 1)
              else if (info.offset.x > 70 || info.velocity.x > 500) ir(passo - 1)
            }}
          >
            <div className="tutorial-art">
              <Ilustracao />
            </div>
            <h1 className="display tutorial-title">{titulo}</h1>
            <p className="tutorial-text">{texto}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="tutorial-bottom">
        {/* Indicador "minhoca": o ponto ativo estica, como nos ViewPagers do Android */}
        <div className="dots" role="tablist" aria-label="Passos do tutorial">
          {PASSOS.map((p, i) => (
            <motion.button
              key={p.titulo}
              type="button"
              role="tab"
              aria-selected={i === passo}
              aria-label={`Passo ${i + 1}`}
              className="dot"
              onClick={() => ir(i)}
              animate={{
                width: i === passo ? 28 : 8,
                backgroundColor: i === passo ? '#1f1d1a' : 'rgba(255,255,255,0.5)',
              }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          ))}
        </div>

        <motion.button
          type="button"
          className="btn btn-primary"
          whileTap={{ scale: 0.97 }}
          onClick={() => (ultimo ? onDone() : ir(passo + 1))}
          layout
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={ultimo ? 'fim' : 'prox'}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {ultimo ? 'Começar a usar' : 'Próximo'}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </motion.div>
  )
}

/* ---------- Ilustrações animadas ---------- */

function IlustracaoQR() {
  return (
    <div className="art-qr">
      <QrCode size={96} strokeWidth={1.6} />
      {['tl', 'tr', 'bl', 'br'].map((c) => (
        <motion.span
          key={c}
          className={`corner corner-${c}`}
          animate={{ scale: [1, 0.9, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      <motion.span
        className="scanline"
        animate={{ top: ['14%', '82%', '14%'] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  )
}

function IlustracaoLista() {
  return (
    <div className="art-lista">
      {[0, 1, 2].map((i) => (
        <div key={i} className="art-row">
          <motion.span
            className="art-check"
            animate={{
              backgroundColor: ['#ffffff', '#138a4b', '#138a4b', '#ffffff'],
              borderColor: ['#1f1d1a', '#138a4b', '#138a4b', '#1f1d1a'],
            }}
            transition={{
              duration: 3.6,
              times: [0, 0.12, 0.85, 1],
              delay: 0.4 + i * 0.45,
              repeat: Infinity,
              repeatDelay: 0.4,
            }}
          >
            <Check size={16} strokeWidth={3} color="#fff" />
          </motion.span>
          <span className="art-bar" style={{ width: `${78 - i * 16}%` }} />
        </div>
      ))}
    </div>
  )
}

function IlustracaoAlerta() {
  return (
    <div className="art-alerta">
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className="art-pulse"
          animate={{ scale: [1, 1.9], opacity: [0.55, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }}
        />
      ))}
      <motion.div
        className="art-alerta-core"
        animate={{ rotate: [0, -8, 8, -5, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 1.4 }}
      >
        <Flame size={56} strokeWidth={2} />
      </motion.div>
      <BellRing className="art-bell" size={28} />
    </div>
  )
}
