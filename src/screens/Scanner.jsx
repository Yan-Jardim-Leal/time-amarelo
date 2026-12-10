import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { useDados } from '../lib/dados'
import { acharEquipamento } from '../data/mock'

// O QR abre o PWA com uma URL curta (https://…/e/EXT-07). Com a câmara do telemóvel
// ou, aqui, com a leitura dentro da app (BarcodeDetector), o resultado é o mesmo.
export default function Scanner({ visitante = false }) {
  const nav = useNav()
  const toast = useToast()
  const { equipamentos } = useDados()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const demo = useRef(0)
  const [camera, setCamera] = useState('pedir') // pedir | on | erro
  const [travado, setTravado] = useState(false)

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
    },
    [],
  )

  const lido = useCallback(
    (codigo) => {
      const achado = acharEquipamento(equipamentos, codigo)
      if (!achado) {
        toast('Este QR não é de um equipamento registado.', 'erro')
        return false
      }
      setTravado(true)
      navigator.vibrate?.(35)
      setTimeout(() => {
        nav.push('registo', { equipId: achado.id, visitante, origem: 'scanner' })
        setTravado(false)
      }, 260)
      return true
    },
    [equipamentos, nav, toast, visitante],
  )

  // A câmara abre logo: o objetivo é ler em menos de 30 segundos
  useEffect(() => {
    let cancelado = false
    async function abrir() {
      if (!navigator.mediaDevices?.getUserMedia) return setCamera('erro')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (cancelado) return stream.getTracks().forEach((t) => t.stop())
        streamRef.current = stream
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setCamera('on')
      } catch {
        setCamera('erro')
      }
    }
    abrir()
    return () => {
      cancelado = true
    }
  }, [])

  useEffect(() => {
    if (camera !== 'on' || !('BarcodeDetector' in window)) return
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    let ativo = true
    const id = setInterval(async () => {
      if (!ativo || !videoRef.current || travado) return
      try {
        const [codigo] = await detector.detect(videoRef.current)
        if (codigo && ativo) lido(codigo.rawValue)
      } catch {
        // quadro ainda não disponível
      }
    }, 300)
    return () => {
      ativo = false
      clearInterval(id)
    }
  }, [camera, lido, travado])

  function simular() {
    const e = equipamentos[demo.current % equipamentos.length]
    demo.current += 1
    lido(`https://sinal.amarelo/e/${e.id}`)
  }

  return (
    <div className="screen scanner">
      <video ref={videoRef} className={camera === 'on' ? 'scanner-video on' : 'scanner-video'} playsInline muted />

      <header className="reg-head">
        <button type="button" className="icon-btn on-dark" onClick={nav.pop} aria-label="Voltar">
          <ChevronLeft size={28} strokeWidth={2} />
        </button>
      </header>

      <div className="viewfinder-area">
        <motion.div className="viewfinder" animate={travado ? { scale: 0.88 } : { scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 26 }}>
          {['tl', 'tr', 'bl', 'br'].map((c) => (
            <span key={c} className={`vf-corner vf-${c}${travado ? ' locked' : ''}`} />
          ))}
        </motion.div>
        <p className="scanner-hint">
          {camera === 'erro' ? 'Sem acesso à câmara. Use a leitura simulada.' : 'Aponte para o QR do equipamento'}
        </p>
      </div>

      <div className="scanner-actions">
        <button type="button" className="text-btn on-dark" onClick={simular}>
          Simular leitura
        </button>
      </div>
    </div>
  )
}
