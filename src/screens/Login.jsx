import { useState } from 'react'
import { motion, useAnimate } from 'motion/react'
import { Eye, EyeOff } from 'lucide-react'
import SignalMark from '../components/SignalMark'

const SHEET = { type: 'spring', stiffness: 260, damping: 30, delay: 0.15 }

export default function Login({ onLogin, onVisitante }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [formRef, animate] = useAnimate()

  function entrar(e) {
    e.preventDefault()
    if (!email.trim() || !senha) {
      setErro('Preencha o e-mail e a palavra-passe.')
      // O "não" balançando da tela de login do macOS
      animate(formRef.current, { x: [0, -14, 12, -9, 6, -3, 0] }, { duration: 0.45 })
      navigator.vibrate?.([30, 40, 30])
      return
    }
    setErro('')
    setCarregando(true)
    setTimeout(() => onLogin(email.trim()), 900)
  }

  return (
    <motion.div
      className="phase login"
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.3 } }}
    >
      <div className="login-hero">
        <motion.div layoutId="brand-mark" className="login-mark">
          <SignalMark size={64} />
        </motion.div>
        <motion.h1 layoutId="brand-word" className="display login-word">
          Sinal Amarelo
        </motion.h1>
      </div>

      <motion.form
        className="login-sheet"
        onSubmit={entrar}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={SHEET}
        noValidate
      >
        <div ref={formRef} className="login-fields">
          <div>
            <h2 className="display login-title">Entrar</h2>
            <p className="login-sub">Use o acesso da sua entidade.</p>
          </div>

          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              className="input"
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="nome@entidade.pt"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="senha">Palavra-passe</label>
            <div className="input-wrap">
              <input
                id="senha"
                className="input"
                type={verSenha ? 'text' : 'password'}
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn input-action"
                onClick={() => setVerSenha((v) => !v)}
                aria-label={verSenha ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
              >
                {verSenha ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <p className="form-error" role="alert">
            {erro}
          </p>
        </div>

        <motion.button
          className="btn btn-primary"
          type="submit"
          disabled={carregando}
          whileTap={{ scale: 0.97 }}
        >
          {carregando ? <span className="spinner" aria-label="A entrar" /> : 'Entrar'}
        </motion.button>
        <button type="button" className="link-btn" onClick={onVisitante}>
          Reportar um problema, sem conta
        </button>
      </motion.form>
    </motion.div>
  )
}
