import { useState } from 'react'
import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { Camera, X } from 'lucide-react'
import { useLayer, useNav } from '../lib/navigation'
import { tiposOcorrencia } from '../data/mock'

const GRAVIDADES = [
  { id: 'baixa', nome: 'Baixa', cor: 'var(--rota)' },
  { id: 'media', nome: 'Média', cor: 'var(--sinal)' },
  { id: 'alta', nome: 'Alta', cor: 'var(--extintor)' },
]

export default function Incident({ equipamento, local: localInicial = '' }) {
  const nav = useNav()
  const layer = useLayer()
  const [tipo, setTipo] = useState(equipamento ? 'Equipamento danificado' : '')
  const [gravidade, setGravidade] = useState('media')
  const [local, setLocal] = useState(localInicial)
  const [descricao, setDescricao] = useState(
    equipamento ? `Equipamento ${equipamento}: ` : '',
  )
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [protocolo, setProtocolo] = useState(null)
  const [formRef, animate] = useAnimate()

  function enviar(e) {
    e.preventDefault()
    if (!tipo || !local.trim()) {
      setErro(!tipo ? 'Escolha o tipo de ocorrência.' : 'Informe onde aconteceu.')
      animate(formRef.current, { x: [0, -12, 10, -7, 4, 0] }, { duration: 0.4 })
      return
    }
    setErro('')
    setEnviando(true)
    setTimeout(() => {
      setProtocolo(`OC-${String(Math.floor(Math.random() * 9000) + 1000)}`)
      navigator.vibrate?.(40)
    }, 1000)
  }

  return (
    <div className="screen incident">
      <div className="grabber" onPointerDown={layer?.startDrag} />
      <header className="modal-head">
        <h1 className="display">Registrar ocorrência</h1>
        <button type="button" className="icon-btn" onClick={nav.pop} aria-label="Fechar">
          <X size={24} />
        </button>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {protocolo ? (
          <Sucesso key="ok" protocolo={protocolo} onVoltar={nav.popToRoot} />
        ) : (
          <motion.form
            key="form"
            ref={formRef}
            className="incident-form"
            onSubmit={enviar}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
            noValidate
          >
            <fieldset className="field">
              <legend className="field-label">O que aconteceu?</legend>
              <div className="chips">
                {tiposOcorrencia.map((t) => (
                  <motion.button
                    key={t}
                    type="button"
                    className={tipo === t ? 'chip chip-on' : 'chip'}
                    aria-pressed={tipo === t}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setTipo(t)}
                  >
                    {t}
                  </motion.button>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend className="field-label">Gravidade</legend>
              <div className="severity">
                {GRAVIDADES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="sev-btn"
                    aria-pressed={gravidade === g.id}
                    onClick={() => setGravidade(g.id)}
                  >
                    {gravidade === g.id && (
                      <motion.span
                        layoutId="sev-pill"
                        className="sev-pill"
                        style={{ background: g.cor }}
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      />
                    )}
                    <span className={g.id === 'media' || gravidade !== g.id ? 'sev-label' : 'sev-label light'}>
                      {g.nome}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor="local">Onde?</label>
              <input
                id="local"
                className="input"
                placeholder="Ex.: Galpão 2, perto da coluna C4"
                value={local}
                onChange={(e) => setLocal(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="descricao">Descrição</label>
              <textarea
                id="descricao"
                className="input"
                placeholder="Conte o que você viu e se alguém se feriu."
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </div>

            <button type="button" className="photo-btn">
              <Camera size={22} /> Adicionar foto
            </button>

            <p className="form-error" role="alert">
              {erro}
            </p>

            <motion.button
              type="submit"
              className="btn btn-red"
              whileTap={{ scale: 0.97 }}
              disabled={enviando}
            >
              {enviando ? <span className="spinner" aria-label="Enviando" /> : 'Enviar ocorrência'}
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}

function Sucesso({ protocolo, onVoltar }) {
  return (
    <motion.div
      className="success"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    >
      <motion.svg viewBox="0 0 96 96" width="112" height="112" aria-hidden>
        <motion.circle
          cx="48"
          cy="48"
          r="42"
          fill="var(--rota-claro)"
          stroke="var(--rota)"
          strokeWidth="5"
          initial={{ pathLength: 0, scale: 0.6 }}
          animate={{ pathLength: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
        />
        <motion.path
          d="M30 50 43 62 67 36"
          fill="none"
          stroke="var(--rota)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.45, duration: 0.35, ease: 'easeOut' }}
        />
      </motion.svg>
      <h2 className="display success-title">Ocorrência enviada</h2>
      <p className="success-text">
        A brigada e o responsável pela segurança foram avisados. Guarde o protocolo para
        acompanhar.
      </p>
      <p className="protocolo">{protocolo}</p>
      <motion.button
        type="button"
        className="btn btn-primary"
        whileTap={{ scale: 0.97 }}
        onClick={onVoltar}
      >
        Voltar ao início
      </motion.button>
    </motion.div>
  )
}
