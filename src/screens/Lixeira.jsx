import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { RotateCcw, Trash2 } from 'lucide-react'
import TopBar from '../components/TopBar'
import SoConsulta from '../components/SoConsulta'
import { useToast } from '../components/Toast'
import { apagarDeVez, restaurarRegistro, useLixeira } from '../lib/registros-store'
import { apagarArquivo } from '../lib/db'
import { usePermissoes } from '../lib/cargos'
import { dataHoraBR } from '../lib/formatar'
import { RS, rotuloRS } from '../data/registros'

/**
 * Registros excluídos: dá para restaurar ou apagar de vez (com as fotos e os anexos).
 * Só quem pode excluir chega aqui.
 */
export default function Lixeira() {
  const lista = useLixeira()
  const toast = useToast()
  const { pode } = usePermissoes()
  const [confirmando, setConfirmando] = useState(null)

  async function apagar(codigo) {
    if (confirmando !== codigo) return setConfirmando(codigo)
    const chaves = apagarDeVez(codigo)
    for (const k of chaves) await apagarArquivo(k).catch(() => {})
    setConfirmando(null)
    toast(`${codigo} apagado de vez${chaves.length ? `, com ${chaves.length} ${chaves.length === 1 ? 'arquivo' : 'arquivos'}` : ''}.`)
  }

  return (
    <div className="screen lixeira">
      <TopBar title="Lixeira" />
      <div className="lixeira-inner">
        <SoConsulta acao="excluir" texto="Só o responsável e o delegado de segurança gerem a lixeira." />
        <p className="panel-muted">Registros excluídos não entram nas listas, nas exportações nem nos avisos. Restaurar devolve o registro como estava.</p>

        {lista.length === 0 && <p className="reg-empty">A lixeira está vazia.</p>}

        <ul className="reg-list lixeira-lista">
          <AnimatePresence initial={false}>
            {lista.map((r) => (
              <motion.li key={r.codigo} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                <div className="reg-card lixeira-card">
                  <div className="lixeira-topo">
                    <span className="rs-badge">{rotuloRS(r.rs)}</span>
                    <span>
                      <strong>{r.codigo}</strong>
                      <span className="panel-muted">{RS[r.rs].titulo}</span>
                    </span>
                  </div>
                  <p className="lixeira-motivo">“{r.excluido.motivo}”</p>
                  <p className="panel-muted">
                    Excluído por {r.excluido.por}, {dataHoraBR(r.excluido.em)}.
                  </p>
                  {pode('excluir') && (
                    <div className="lixeira-acoes">
                      <button
                        type="button"
                        className="chip"
                        onClick={() => {
                          restaurarRegistro(r.codigo)
                          toast(`${r.codigo} restaurado.`)
                        }}
                      >
                        <RotateCcw size={15} /> Restaurar
                      </button>
                      <button type="button" className={confirmando === r.codigo ? 'chip chip-danger chip-on' : 'chip chip-danger'} onClick={() => apagar(r.codigo)}>
                        <Trash2 size={15} /> {confirmando === r.codigo ? 'Toque de novo: não dá para desfazer' : 'Apagar de vez'}
                      </button>
                    </div>
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  )
}
