import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Camera, ClipboardCheck, ClipboardPen, ScanLine } from 'lucide-react'
import TopBar from '../components/TopBar'
import BottomSheet from '../components/BottomSheet'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { formatarData } from '../data/mock'
import { acharItem, ondeFica, statusDe, todosElementos } from '../lib/elementos-store'

const STATUS = {
  ok: { texto: 'Em dia', classe: 'pill-ok' },
  pendente: { texto: 'Atenção', classe: 'pill-warn' },
  vencido: { texto: 'Vencido', classe: 'pill-red' },
}

export default function Scanner() {
  const nav = useNav()
  const toast = useToast()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [camera, setCamera] = useState('off') // off | on | erro
  const [travado, setTravado] = useState(false)
  const [equip, setEquip] = useState(null)

  const pararCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => pararCamera, [pararCamera])

  const lido = useCallback(
    (codigo) => {
      const achado = acharItem(codigo)
      if (!achado) {
        toast('Este QR code não é de um equipamento cadastrado.', 'erro')
        return false
      }
      // Os cantos "agarram" o código antes da ficha subir
      setTravado(true)
      navigator.vibrate?.(35)
      setTimeout(() => {
        setEquip(achado)
        setTravado(false)
      }, 420)
      return true
    },
    [toast],
  )

  async function usarCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera('erro')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCamera('on')
    } catch {
      setCamera('erro')
    }
  }

  // Leitura com a BarcodeDetector API, quando o navegador oferece (Chrome no Android)
  useEffect(() => {
    if (camera !== 'on' || equip || !('BarcodeDetector' in window)) return
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    let ativo = true
    const id = setInterval(async () => {
      if (!ativo || !videoRef.current) return
      try {
        const [codigo] = await detector.detect(videoRef.current)
        if (codigo && ativo && lido(codigo.rawValue)) ativo = false
      } catch {
        // quadro ainda não disponível
      }
    }, 300)
    return () => {
      ativo = false
      clearInterval(id)
    }
  }, [camera, equip, lido])

  function simular() {
    const lista = todosElementos().filter((x) => x.categoria === 'equipamento')
    const e = lista[Math.floor(Math.random() * lista.length)]
    lido(`SA:${e.id}`)
  }

  const status = equip && STATUS[statusDe(equip)]

  return (
    <div className="screen scanner">
      <TopBar title="Ler QR code" dark />

      <div className="viewfinder-area">
        <video
          ref={videoRef}
          className={camera === 'on' ? 'scanner-video on' : 'scanner-video'}
          playsInline
          muted
        />

        <motion.div
          className="viewfinder"
          animate={travado ? { scale: 0.82 } : { scale: [1, 1.03, 1] }}
          transition={
            travado
              ? { type: 'spring', stiffness: 500, damping: 22 }
              : { duration: 2, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          {['tl', 'tr', 'bl', 'br'].map((c) => (
            <span key={c} className={`vf-corner vf-${c} ${travado ? 'locked' : ''}`} />
          ))}
          {!travado && (
            <motion.span
              className="vf-line"
              animate={{ top: ['8%', '90%', '8%'] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          {travado && (
            <motion.span
              className="vf-flash"
              initial={{ opacity: 0.7 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            />
          )}
        </motion.div>

        <p className="scanner-hint">
          {camera === 'erro'
            ? 'Não foi possível abrir a câmera. Libere o acesso nas configurações do navegador ou use a leitura simulada.'
            : 'Aponte para o QR code colado no equipamento.'}
        </p>
      </div>

      <div className="scanner-actions">
        {camera !== 'on' && (
          <motion.button
            type="button"
            className="btn btn-yellow"
            whileTap={{ scale: 0.97 }}
            onClick={usarCamera}
          >
            <Camera size={20} /> Usar câmera
          </motion.button>
        )}
        <motion.button
          type="button"
          className="btn btn-ghost-dark"
          whileTap={{ scale: 0.97 }}
          onClick={simular}
        >
          <ScanLine size={20} /> Simular leitura
        </motion.button>
      </div>

      <BottomSheet open={!!equip} onClose={() => setEquip(null)} label="Ficha do equipamento">
        {equip && (
          <div className="equip">
            <div className="equip-head">
              <div>
                <p className="equip-type">{equip.tipo}</p>
                <h2 className="display equip-id">{equip.id}</h2>
              </div>
              <span className={`pill ${status.classe}`}>{status.texto}</span>
            </div>
            <p className="equip-detail">{equip.detalhe}</p>

            <dl className="equip-grid">
              <div>
                <dt>Local</dt>
                <dd>{ondeFica(equip)}</dd>
              </div>
              <div>
                <dt>Última inspeção</dt>
                <dd>{formatarData(equip.ultimaInspecao)}</dd>
              </div>
              <div>
                <dt>Próxima manutenção</dt>
                <dd>{formatarData(equip.proximaManutencao)}</dd>
              </div>
            </dl>

            <div className="equip-actions">
              <motion.button
                type="button"
                className="btn btn-primary"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setEquip(null)
                  toast(`Inspeção de ${equip.id} registrada.`)
                }}
              >
                <ClipboardCheck size={20} /> Registrar inspeção
              </motion.button>
              <motion.button
                type="button"
                className="btn btn-ghost"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  const { id } = equip
                  setEquip(null)
                  nav.push('registro', { equipamento: id }, 'modal')
                }}
              >
                <ClipboardPen size={20} /> Fazer um registro
              </motion.button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
