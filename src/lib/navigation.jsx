import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'

/*
 * Pilha de navegação no estilo nativo.
 *
 * - "push": a tela nova entra pela direita e a anterior recua 30% para a esquerda,
 *   escurecendo — o mesmo movimento do UINavigationController do iOS.
 *   Dá para voltar arrastando da borda esquerda.
 * - "modal": a tela sobe de baixo como um cartão e a anterior encolhe ao fundo,
 *   como as folhas modais do iOS 13+. Dá para fechar arrastando para baixo.
 *
 * Todas as telas da pilha continuam montadas, então rolagem e formulários
 * preenchidos são preservados ao voltar.
 */

const EASE_IOS = [0.32, 0.72, 0, 1]
const PUSH = { type: 'tween', ease: EASE_IOS, duration: 0.5 }
const MODAL = { type: 'spring', stiffness: 320, damping: 34, mass: 0.9 }

const NavContext = createContext(null)

export function useNav() {
  return useContext(NavContext)
}

const LayerContext = createContext(null)

/** Permite que a tela modal ligue o "puxador" de arrastar para fechar. */
export function useLayer() {
  return useContext(LayerContext)
}

// `abrir`: uma tela já empilhada sobre a inicial (ex.: Equipamentos, depois de criar o edifício à mão)
export function Navigator({ screens, initial, abrir, children }) {
  const uid = useRef(0)
  const [stack, setStack] = useState(() => [
    { key: 'root', name: initial, params: {}, presentation: 'root' },
    ...(abrir && screens[abrir] ? [{ key: `${abrir}-inicial`, name: abrir, params: {}, presentation: 'push' }] : []),
  ])

  const push = useCallback((name, params = {}, presentation = 'push') => {
    uid.current += 1
    setStack((s) => [...s, { key: `${name}-${uid.current}`, name, params, presentation }])
  }, [])

  const pop = useCallback(() => {
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))
  }, [])

  const popToRoot = useCallback(() => {
    setStack((s) => s.slice(0, 1))
  }, [])

  const value = useMemo(() => ({ push, pop, popToRoot }), [push, pop, popToRoot])

  return (
    <NavContext.Provider value={value}>
      <AnimatePresence initial={false}>
        {stack.map((entry, i) => {
          const Screen = screens[entry.name]
          return (
            <Layer
              key={entry.key}
              entry={entry}
              depth={stack.length - 1 - i}
              above={stack[i + 1]?.presentation}
              onBack={pop}
            >
              <Screen {...entry.params} />
            </Layer>
          )
        })}
      </AnimatePresence>
      {children}
    </NavContext.Provider>
  )
}

function Layer({ entry, depth, above, onBack, children }) {
  const drag = useDragControls()
  const isTop = depth === 0
  const pres = entry.presentation
  const isModal = pres === 'modal'

  let target = { x: 0, y: 0, scale: 1, borderRadius: isModal ? 22 : 0 }
  if (!isTop) {
    target =
      above === 'modal'
        ? { x: 0, y: 14, scale: 0.92, borderRadius: 22 }
        : { x: '-30%', y: 0, scale: 1, borderRadius: 0 }
  }

  const initial = pres === 'push' ? { x: '100%' } : isModal ? { y: '100%' } : false
  const exit = isModal ? { y: '100%', transition: MODAL } : { x: '100%', transition: PUSH }
  const transition = isModal || above === 'modal' ? MODAL : PUSH

  function onDragEnd(_, info) {
    const offset = isModal ? info.offset.y : info.offset.x
    const velocity = isModal ? info.velocity.y : info.velocity.x
    if (offset > 110 || velocity > 600) onBack()
  }

  const layerApi = useMemo(
    () => ({
      startDrag: (e) => {
        if (isModal) drag.start(e)
      },
    }),
    [drag, isModal],
  )

  return (
    <motion.div
      className={`layer${isModal ? ' layer-modal' : ''}${depth >= 2 ? ' layer-buried' : ''}`}
      initial={initial}
      animate={target}
      exit={exit}
      transition={transition}
      style={{ zIndex: 100 - depth, transformOrigin: '50% 0%' }}
      inert={!isTop}
      aria-hidden={!isTop}
      drag={pres === 'root' ? false : isModal ? 'y' : 'x'}
      dragControls={drag}
      dragListener={false}
      dragConstraints={isModal ? { top: 0, bottom: 0 } : { left: 0, right: 0 }}
      dragElastic={isModal ? { top: 0, bottom: 1 } : { left: 0, right: 1 }}
      dragMomentum={false}
      onDragEnd={onDragEnd}
    >
      <LayerContext.Provider value={layerApi}>{children}</LayerContext.Provider>

      {pres === 'push' && isTop && (
        <div className="edge-swipe" onPointerDown={(e) => drag.start(e)} aria-hidden />
      )}

      <motion.div
        className="layer-shade"
        initial={false}
        animate={{ opacity: isTop ? 0 : 1 }}
        transition={transition}
      />
    </motion.div>
  )
}
