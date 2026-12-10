import { useState } from 'react'
import { motion } from 'motion/react'
import { LogOut } from 'lucide-react'
import BottomSheet from './BottomSheet'
import { useApp } from '../lib/app-context'

/**
 * Botão "Sair da conta" com confirmação. Ao sair, o app volta para a entrada; o cadastro e os
 * registros continuam neste aparelho (ainda não há servidor: são os dados do navegador).
 */
export default function SairDaConta() {
  const app = useApp()
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <motion.button type="button" className="btn btn-ghost btn-danger-text" whileTap={{ scale: 0.97 }} onClick={() => setAberto(true)}>
        <LogOut size={20} /> Sair da conta
      </motion.button>

      <BottomSheet open={aberto} onClose={() => setAberto(false)} label="Sair da conta">
        <div className="sair">
          <span className="sair-ico" aria-hidden>
            <LogOut size={24} />
          </span>
          <h2 className="display sheet-title">Sair da conta?</h2>
          {app.email && (
            <p className="sair-email">
              Conectado como <strong>{app.email}</strong>
            </p>
          )}
          <p className="panel-muted">Você volta para a tela de entrada. Os registros e o cadastro continuam guardados neste aparelho.</p>
          <motion.button type="button" className="btn btn-red" whileTap={{ scale: 0.97 }} onClick={app.sair}>
            <LogOut size={18} /> Sair
          </motion.button>
          <button type="button" className="btn btn-ghost" onClick={() => setAberto(false)}>
            Continuar conectado
          </button>
        </div>
      </BottomSheet>
    </>
  )
}
