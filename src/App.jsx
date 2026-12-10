import { useCallback, useMemo, useState } from 'react'
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'motion/react'
import Splash from './screens/Splash'
import Login from './screens/Login'
import Tutorial from './screens/Tutorial'
import ConfigurarEdificio from './screens/ConfigurarEdificio'
import Home from './screens/Home'
import Scanner from './screens/Scanner'
import Alerts from './screens/Alerts'
import Company from './screens/Company'
import Registro from './screens/Registro'
import Registros from './screens/Registros'
import RegistroDetalhe from './screens/RegistroDetalhe'
import Perfil from './screens/Perfil'
import Equipamentos from './screens/Equipamentos'
import EquipamentoForm from './screens/EquipamentoForm'
import Planta from './screens/Planta'
import Manutencoes from './screens/Manutencoes'
import ImportarQuantitativo from './screens/ImportarQuantitativo'
import Exportar from './screens/Exportar'
import ImportarMAPTela from './screens/ImportarMAPTela'
import Backup from './screens/Backup'
import Lixeira from './screens/Lixeira'
import AlertasPopup from './components/AlertasPopup'
import AtosEmCadeia from './components/AtosEmCadeia'
import { Navigator } from './lib/navigation'
import { AppContext } from './lib/app-context'
import { ToastProvider } from './components/Toast'
import { storage } from './lib/storage'
import { garantirEdificios, listaEdificios } from './lib/edificios'

// O edifício que já está no aparelho entra na lista de edifícios com um id fixo
garantirEdificios()
import './App.css'

const SCREENS = {
  home: Home,
  scanner: Scanner,
  alerts: Alerts,
  company: Company,
  registro: Registro,
  registros: Registros,
  registroDetalhe: RegistroDetalhe,
  perfil: Perfil,
  equipamentos: Equipamentos,
  equipamentoForm: EquipamentoForm,
  planta: Planta,
  manutencoes: Manutencoes,
  importarQuantitativo: ImportarQuantitativo,
  exportar: Exportar,
  importarMAP: ImportarMAPTela,
  backup: Backup,
  lixeira: Lixeira,
}

// splash -> login -> tutorial e montagem do edifício (só no primeiro acesso) -> app
export default function App() {
  const [fase, setFase] = useState('splash')
  const [email, setEmail] = useState(() => storage.sessao())

  const depoisDoLogin = useCallback(
    () => (!storage.tutorialVisto() ? 'tutorial' : !storage.edificioConfigurado() ? 'edificio' : 'app'),
    [],
  )

  const fimSplash = useCallback(() => {
    setFase((f) => (f === 'splash' ? (email ? depoisDoLogin() : 'login') : f))
  }, [email, depoisDoLogin])

  const entrar = useCallback(
    (novoEmail) => {
      storage.entrar(novoEmail)
      setEmail(novoEmail)
      setFase(depoisDoLogin())
    },
    [depoisDoLogin],
  )

  const fimTutorial = useCallback(() => {
    storage.marcarTutorial()
    setFase(storage.edificioConfigurado() ? 'app' : 'edificio')
  }, [])

  // Tela para abrir logo ao entrar no app (o caminho manual termina no cadastro de equipamentos)
  const [abrir, setAbrir] = useState(null)

  const fimEdificio = useCallback((destino) => {
    storage.marcarEdificio()
    setAbrir(typeof destino === 'string' ? destino : null)
    setFase('app')
  }, [])

  const ctx = useMemo(
    () => ({
      email,
      sair: () => {
        storage.sair()
        setEmail(null)
        setFase('login')
      },
      reverTutorial: () => {
        storage.resetarTutorial()
        setFase('tutorial')
      },
      // Apresentação: volta para o envio do projeto do edifício
      montarEdificio: () => {
        storage.resetarEdificio()
        setFase('edificio')
      },
    }),
    [email],
  )

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider value={ctx}>
        <div className="device">
          <ToastProvider>
            <LayoutGroup>
              <AnimatePresence>
                {fase === 'splash' && <Splash key="splash" onDone={fimSplash} />}
                {fase === 'login' && <Login key="login" onLogin={entrar} />}
                {fase === 'tutorial' && <Tutorial key="tutorial" onDone={fimTutorial} />}
                {fase === 'edificio' && <ConfigurarEdificio key="edificio" onPronto={fimEdificio} onPular={() => fimEdificio()} primeiro={listaEdificios().length <= 1} />}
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
                    <Navigator screens={SCREENS} initial="home" abrir={abrir}>
                      <AlertasPopup />
                      <AtosEmCadeia />
                    </Navigator>
                  </motion.div>
                )}
              </AnimatePresence>
            </LayoutGroup>
          </ToastProvider>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  )
}
