import { AnimatePresence, motion, useDragControls } from 'motion/react'

const SPRING = { type: 'spring', stiffness: 380, damping: 36 }

// Folha que sobe de baixo; fecha tocando fora ou arrastando para baixo.
export default function BottomSheet({ open, onClose, children, label }) {
  const drag = useDragControls()

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            className="sheet"
            role="dialog"
            aria-label={label}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SPRING}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 1 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose()
            }}
          >
            <div className="grabber" onPointerDown={(e) => drag.start(e)} />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
