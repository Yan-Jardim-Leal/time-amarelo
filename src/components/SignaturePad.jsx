import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Eraser } from 'lucide-react'

// Área para rubricar com o dedo. O valor é a imagem da rúbrica (data URL) ou ''.
export default function SignaturePad({ id, value, onChange }) {
  const canvasRef = useRef(null)
  const desenhando = useRef(false)
  const ultimo = useRef(null)
  const [vazio, setVazio] = useState(!value)
  const inicial = useRef(value)

  // Ajusta o canvas à densidade da tela e redesenha a rúbrica existente
  useEffect(() => {
    const canvas = canvasRef.current
    const dpr = window.devicePixelRatio || 1
    const { width, height } = canvas.getBoundingClientRect()
    canvas.width = width * dpr
    canvas.height = height * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#1f1d1a'
    // Só na montagem: depois disso o próprio canvas guarda o desenho
    if (inicial.current) {
      const img = new Image()
      img.onload = () => ctx.drawImage(img, 0, 0, width, height)
      img.src = inicial.current
    }
  }, [])

  function ponto(e) {
    const r = canvasRef.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }
  }

  function down(e) {
    e.currentTarget.setPointerCapture(e.pointerId)
    desenhando.current = true
    ultimo.current = ponto(e)
  }

  function move(e) {
    if (!desenhando.current) return
    const p = ponto(e)
    const a = ultimo.current
    const ctx = canvasRef.current.getContext('2d')
    // Traço mais fino quando o dedo vai rápido, como caneta de verdade
    const vel = Math.hypot(p.x - a.x, p.y - a.y) / Math.max(1, p.t - a.t)
    ctx.lineWidth = Math.max(1.4, 3.6 - vel * 1.6)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    ultimo.current = p
    if (vazio) setVazio(false)
  }

  function up() {
    if (!desenhando.current) return
    desenhando.current = false
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  function limpar() {
    const c = canvasRef.current
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
    setVazio(true)
    onChange('')
  }

  return (
    <div className="sig">
      <canvas
        id={id}
        ref={canvasRef}
        className="sig-canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label="Área para rubricar com o dedo"
      />
      {vazio && <span className="sig-hint">Rubrique aqui com o dedo</span>}
      <span className="sig-line" aria-hidden />
      {!vazio && (
        <motion.button
          type="button"
          className="sig-clear"
          onClick={limpar}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Eraser size={16} /> Limpar
        </motion.button>
      )}
    </div>
  )
}
