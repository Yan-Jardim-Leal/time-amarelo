import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, TriangleAlert } from 'lucide-react'

const ToastContext = createContext(() => {})

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()

  const show = useCallback((texto, tipo = 'ok') => {
    clearTimeout(timer.current)
    setToast({ texto, tipo, id: Date.now() })
    // Mensagens longas ficam mais tempo na tela
    timer.current = setTimeout(() => setToast(null), Math.max(2600, texto.length * 55))
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-slot" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              className={`toast toast-${toast.tipo}`}
              initial={{ y: 40, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 500, damping: 32 }}
            >
              {toast.tipo === 'ok' ? <CircleCheck size={20} /> : <TriangleAlert size={20} />}
              {toast.texto}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
