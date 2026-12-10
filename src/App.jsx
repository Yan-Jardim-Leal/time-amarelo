import { useCallback, useMemo, useState } from 'react'
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react'
import Splash from './screens/Splash'
import Login from './screens/Login'
import Tutorial from './screens/Tutorial'
import Home from './screens/Home'
import Scanner from './screens/Scanner'
import Pendencias from './screens/Pendencias'
import Pendencia from './screens/Pendencia'
import Registo from './screens/Registo'
import Company from './screens/Company'
import { Navigator } from './lib/navigation'
import { AppContext } from './lib/app-context'
import { ToastProvider } from './components/Toast'
import { storage } from './lib/storage'
import { DadosProvider } from './lib/dados'
import './App.css'

const SCREENS = {
  home: Home,
  scanner: Scanner,
  pendencias: Pendencias,
  pendencia: Pendencia,
  registo: Registo,
  company: Company,
}

// splash -> login -> tutorial (só no primeiro acesso) -> app
export default function App() {
  const [fase, setFase] = useState('splash')
  const [email, setEmail] = useState(() => storage.sessao())
  const [visitante, setVisitante] = useState(false)

  const depoisDoLogin = useCallback(() => (storage.tutorialVisto() ? 'app' : 'tutorial'), [])

  const fimSplash = useCallback(() => {
    setFase((f) => (f === 'splash' ? (email ? depoisDoLogin() : 'login') : f))
  }, [email, depoisDoLogin])

  const entrar = useCallback(
    (novoEmail) => {
      storage.entrar(novoEmail)
      setEmail(novoEmail)
      setVisitante(false)
      setFase(depoisDoLogin())
    },
    [depoisDoLogin],
  )

  // Reporte sem conta (RF09): entra direto, sem tutorial
  const entrarVisitante = useCallback(() => {
    setVisitante(true)
    setFase('app')
  }, [])

  const fimTutorial = useCallback(() => {
    storage.marcarTutorial()
    setFase('app')
  }, [])

  const ctx = useMemo(
    () => ({
      email,
      perfil: visitante ? 'visitante' : 'gestor',
      sair: () => {
        storage.sair()
        setEmail(null)
        setVisitante(false)
        setFase('login')
      },
      reverTutorial: () => {
        storage.resetarTutorial()
        setFase('tutorial')
      },
    }),
    [email, visitante],
  )

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider value={ctx}>
        <div className="device">
          <ToastProvider>
            <DadosProvider>
            <LayoutGroup>
              <AnimatePresence>
                {fase === 'splash' && <Splash key="splash" onDone={fimSplash} />}
                {fase === 'login' && <Login key="login" onLogin={entrar} onVisitante={entrarVisitante} />}
                {fase === 'tutorial' && <Tutorial key="tutorial" onDone={fimTutorial} />}
                {fase === 'app' && (
                  // Entrada do app: leve "zoom de abertura", como abrir um app na tela inicial
                  <motion.div
                    key="app"
                    className="phase"
                    initial={{ opacity: 0, scale: 1.06 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 240, damping: 30 }}
                  >
                    <Navigator screens={SCREENS} initial="home" />
                  </motion.div>
                )}
              </AnimatePresence>
            </LayoutGroup>
            </DadosProvider>
          </ToastProvider>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  )
}
