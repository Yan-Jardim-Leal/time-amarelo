import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BellRing, Mail } from 'lucide-react'
import { useNav } from '../lib/navigation'
import { useConfigAlertas, useElementos } from '../lib/elementos-store'
import { dispararAlertas, textoAlerta } from '../lib/alertas'

/*
 * Pop-up de alertas de manutenção. Confere os prazos ao abrir o app e sempre que o
 * cadastro ou a configuração muda; só mostra o que ainda não foi avisado.
 */
export default function AlertasPopup() {
  const nav = useNav()
  const elementos = useElementos()
  const config = useConfigAlertas()
  const [alertas, setAlertas] = useState([])
  const primeira = useRef(true)

  useEffect(() => {
    // Na abertura espera a home terminar de entrar
    const t = setTimeout(
      () => {
        const novos = dispararAlertas()
        if (novos.length && config.popup) setAlertas((a) => [...novos, ...a])
      },
      primeira.current ? 1600 : 500,
    )
    primeira.current = false
    return () => clearTimeout(t)
  }, [elementos, config])

  const fechar = () => setAlertas([])
  const emails = alertas.reduce((n, a) => n + a.emails.length, 0)

  return (
    <AnimatePresence>
      {alertas.length > 0 && (
        <>
          <motion.div key="fundo" className="sheet-backdrop alert-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fechar} />
          <motion.div
            key="popup"
            className="alert-pop"
            role="alertdialog"
            aria-labelledby="alert-pop-title"
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          >
            <motion.span
              className="alert-bell"
              animate={{ rotate: [0, -16, 14, -10, 6, 0] }}
              transition={{ duration: 0.7, delay: 0.25 }}
            >
              <BellRing size={26} />
            </motion.span>
            <h2 id="alert-pop-title" className="display alert-title">
              {alertas.length === 1 ? 'Manutenção chegando' : `${alertas.length} manutenções pedem atenção`}
            </h2>
            <ul className="alert-items">
              {alertas.slice(0, 5).map((a, i) => (
                <motion.li
                  key={a.chave}
                  className={a.dias < 0 ? 'alert-item vencida' : 'alert-item'}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                >
                  {textoAlerta(a)}
                </motion.li>
              ))}
              {alertas.length > 5 && <li className="alert-more">e mais {alertas.length - 5}</li>}
            </ul>
            {emails > 0 && (
              <p className="alert-mail">
                <Mail size={14} /> {emails === 1 ? '1 e-mail registrado' : `${emails} e-mails registrados`} para os responsáveis
              </p>
            )}
            <div className="alert-btns">
              <button type="button" className="btn btn-ghost" onClick={fechar}>
                Depois
              </button>
              <motion.button
                type="button"
                className="btn btn-primary"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  fechar()
                  nav.push('manutencoes')
                }}
              >
                Ver manutenções
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
