import { useEffect } from 'react'
import { motion, stagger, useAnimate } from 'motion/react'
import { TRI_PATH } from '../components/SignalMark'

/*
 * Intro: a placa de atenção é "pintada" em traço laranja sobre fundo branco,
 * o ponto de exclamação cai no lugar, a placa pisca duas vezes como um giroflex
 * e o gradiente da marca inunda a tela a partir dela (revelação circular, como o splash do Android 12).
 * O nome entra letra por letra. Depois a marca viaja até o topo do login (elemento compartilhado).
 */

const NOME = 'Vigora'

export default function Splash({ onDone }) {
  const [scope, animate] = useAnimate()

  useEffect(() => {
    let cancelado = false
    const seq = animate([
      ['.tri-draw', { pathLength: [0, 1] }, { duration: 0.9, ease: [0.65, 0, 0.35, 1] }],
      ['.tri-fill', { opacity: [0, 1] }, { duration: 0.25 }],
      // O traço laranja some para deixar aparecer o contorno escuro da placa
      ['.tri-draw', { opacity: [1, 0] }, { duration: 0.25, at: '<' }],
      ['.bang', { scaleY: [0, 1] }, { type: 'spring', stiffness: 600, damping: 18, at: '-0.05' }],
      ['.dot', { scale: [0, 1] }, { type: 'spring', stiffness: 700, damping: 14, at: '-0.15' }],
      ['.ring-1', { scale: [1, 2.4], opacity: [0.8, 0] }, { duration: 0.8, ease: 'easeOut' }],
      ['.ring-2', { scale: [1, 2.4], opacity: [0.8, 0] }, { duration: 0.8, ease: 'easeOut', at: '-0.55' }],
      [
        '.flood',
        { clipPath: ['circle(0% at 50% 44%)', 'circle(140% at 50% 44%)'] },
        { duration: 0.75, ease: [0.76, 0, 0.24, 1], at: '-0.45' },
      ],
      [
        '.letra',
        { y: [28, 0], opacity: [0, 1] },
        { delay: stagger(0.035), duration: 0.5, ease: [0.22, 1, 0.36, 1], at: '-0.3' },
      ],
      ['.legenda', { opacity: [0, 1] }, { duration: 0.4, at: '-0.2' }],
    ])
    seq.then(() => {
      if (!cancelado) setTimeout(() => !cancelado && onDone(), 650)
    })
    return () => {
      cancelado = true
      seq.stop()
    }
  }, [animate, onDone])

  return (
    <motion.div
      ref={scope}
      className="phase splash"
      exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.25 } }}
      onClick={onDone}
    >
      <div className="flood" />

      <div className="splash-center">
        <div className="splash-mark-wrap">
          <span className="ring ring-1" />
          <span className="ring ring-2" />
          <motion.div layoutId="brand-mark" className="splash-mark">
            <svg viewBox="0 0 64 64" width="128" height="128" aria-hidden>
              <defs>
                <linearGradient id="sinal-grad-splash" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff751f" />
                  <stop offset="1" stopColor="#ad1010" />
                </linearGradient>
              </defs>
              <path
                className="tri-fill"
                d={TRI_PATH}
                fill="url(#sinal-grad-splash)"
                stroke="var(--grafite)"
                strokeWidth="5"
                strokeLinejoin="round"
                style={{ opacity: 0 }}
              />
              <motion.path
                className="tri-draw"
                d={TRI_PATH}
                fill="none"
                stroke="var(--sinal)"
                strokeWidth="5"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
              />
              <path
                className="bang"
                d="M32 24v16"
                stroke="var(--grafite)"
                strokeWidth="6"
                strokeLinecap="round"
                style={{ transformOrigin: '32px 24px', transform: 'scaleY(0)' }}
              />
              <circle
                className="dot"
                cx="32"
                cy="48"
                r="3.6"
                fill="var(--grafite)"
                style={{ transformOrigin: '32px 48px', transform: 'scale(0)' }}
              />
            </svg>
          </motion.div>
        </div>

        <motion.h1 layoutId="brand-word" className="display splash-word" aria-label={NOME}>
          {NOME.split('').map((c, i) => (
            <span key={i} className="letra" aria-hidden style={{ opacity: 0 }}>
              {c === ' ' ? ' ' : c}
            </span>
          ))}
        </motion.h1>
        <p className="legenda" style={{ opacity: 0 }}>
          Segurança contra incêndio no dia a dia
        </p>
      </div>

      <span className="sr-only">Toque para pular a introdução</span>
    </motion.div>
  )
}
