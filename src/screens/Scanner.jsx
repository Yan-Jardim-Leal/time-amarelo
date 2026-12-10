import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, Camera, CameraOff, ClipboardCheck, Image as ImageIcon, Map as MapIcon, Printer } from 'lucide-react'
import TopBar from '../components/TopBar'
import BottomSheet from '../components/BottomSheet'
import FichaEquipamento from '../components/FichaEquipamento'
import { registrarOperacaoDe } from '../components/Operacoes'
import { useToast } from '../components/Toast'
import { useNav } from '../lib/navigation'
import { acharItem, registrarInspecao, todosElementos, useElementos } from '../lib/elementos-store'
import { codigoDoQR, imprimirEtiquetas, lerDaFoto, lerDoVideo } from '../lib/qr'
import { usePermissoes } from '../lib/cargos'
import SoConsulta from '../components/SoConsulta'

export default function Scanner() {
  const { pode } = usePermissoes()
  const nav = useNav()
  const toast = useToast()
  const elementos = useElementos()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const pararLeitura = useRef(null)
  const fotoRef = useRef(null)
  const ultimoErro = useRef({ texto: '', em: 0 })
  const [camera, setCamera] = useState('off') // off | ligando | on | erro | inseguro
  const [travado, setTravado] = useState(false)
  const [aberto, setAberto] = useState(null) // id do equipamento lido
  const [lendoFoto, setLendoFoto] = useState(false)
  // A ficha acompanha o cadastro (inspeção registrada aparece na hora no histórico)
  const equip = aberto && elementos.find((e) => e.id === aberto)

  const pararCamera = useCallback(() => {
    pararLeitura.current?.()
    pararLeitura.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => pararCamera, [pararCamera])

  /** Trata o texto lido. Devolve false para continuar lendo (código desconhecido). */
  const lido = useCallback(
    (texto) => {
      const achado = acharItem(codigoDoQR(texto))
      if (!achado) {
        // Não repete o aviso a cada quadro enquanto o mesmo QR está na frente da câmera
        const agora = Date.now()
        if (ultimoErro.current.texto !== texto || agora - ultimoErro.current.em > 3000) {
          toast('Este QR code não é de um equipamento cadastrado.', 'erro')
          ultimoErro.current = { texto, em: agora }
        }
        return false
      }
      // Os cantos "agarram" o código antes da ficha subir
      setTravado(true)
      navigator.vibrate?.(35)
      setTimeout(() => {
        setAberto(achado.id)
        setTravado(false)
      }, 420)
      return true
    },
    [toast],
  )

  const comecarLeitura = useCallback(async () => {
    pararLeitura.current?.()
    pararLeitura.current = await lerDoVideo(videoRef.current, lido)
  }, [lido])

  async function usarCamera() {
    if (!window.isSecureContext) return setCamera('inseguro')
    if (!navigator.mediaDevices?.getUserMedia) return setCamera('erro')
    setCamera('ligando')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCamera('on')
      comecarLeitura()
    } catch {
      setCamera('erro')
    }
  }

  async function lerFoto(e) {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (!arquivo) return
    setLendoFoto(true)
    try {
      const texto = await lerDaFoto(arquivo)
      if (!texto) toast('Não encontrei um QR code nessa foto. Tente mais perto e com boa luz.', 'erro')
      else lido(texto)
    } catch {
      toast('Não consegui abrir essa imagem.', 'erro')
    } finally {
      setLendoFoto(false)
    }
  }

  function fecharFicha() {
    setAberto(null)
    // Volta a procurar QR codes se a câmera continua ligada
    if (streamRef.current) setTimeout(comecarLeitura, 400)
  }

  function simular() {
    const lista = todosElementos().filter((x) => x.categoria === 'equipamento')
    const e = lista[Math.floor(Math.random() * lista.length)]
    lido(`SA:${e.id}`)
  }

  const aviso = {
    off: 'Aponte a câmera para o QR code colado no equipamento.',
    ligando: 'Abrindo a câmera...',
    on: 'Procurando QR code. Mantenha a etiqueta dentro do quadro.',
    erro: 'Não foi possível abrir a câmera. Libere o acesso nas configurações do navegador ou leia de uma foto.',
    inseguro: 'A câmera só abre em endereço seguro (https). Leia de uma foto ou abra o app pelo endereço seguro.',
  }[camera]

  return (
    <div className="screen scanner">
      <TopBar title="Ler QR code" dark />

      <div className="viewfinder-area">
        <video ref={videoRef} className={camera === 'on' ? 'scanner-video on' : 'scanner-video'} playsInline muted />

        <motion.div
          className="viewfinder"
          animate={travado ? { scale: 0.82 } : { scale: [1, 1.03, 1] }}
          transition={travado ? { type: 'spring', stiffness: 500, damping: 22 } : { duration: 2, repeat: Infinity, ease: 'easeInOut' }}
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
          {travado && <motion.span className="vf-flash" initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.4 }} />}
        </motion.div>

        <p className="scanner-hint">
          {(camera === 'erro' || camera === 'inseguro') && <AlertTriangle size={14} />} {aviso}
        </p>
      </div>

      <div className="scanner-actions">
        {camera !== 'on' ? (
          <motion.button type="button" className="btn btn-yellow" whileTap={{ scale: 0.97 }} onClick={usarCamera} disabled={camera === 'ligando'}>
            {camera === 'ligando' ? <span className="spinner" /> : <Camera size={20} />} Usar câmera
          </motion.button>
        ) : (
          <motion.button
            type="button"
            className="btn btn-ghost-dark"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              pararCamera()
              setCamera('off')
            }}
          >
            <CameraOff size={20} /> Desligar câmera
          </motion.button>
        )}
        <input ref={fotoRef} type="file" accept="image/*" className="sr-only" onChange={lerFoto} aria-label="Foto do QR code" />
        <motion.button type="button" className="btn btn-ghost-dark" whileTap={{ scale: 0.97 }} onClick={() => fotoRef.current.click()} disabled={lendoFoto}>
          {lendoFoto ? <span className="spinner" /> : <ImageIcon size={20} />} Ler de uma foto
        </motion.button>
        <button type="button" className="link-btn scanner-demo" onClick={simular}>
          Simular uma leitura (demonstração)
        </button>
      </div>

      <BottomSheet open={!!equip} onClose={fecharFicha} label="Ficha do equipamento">
        {equip && (
          <FichaEquipamento
            el={equip}
            onRegistrarOperacao={
              pode('registrar')
                ? (op) => {
                    const el = equip
                    setAberto(null)
                    registrarOperacaoDe(nav, el, op)
                  }
                : undefined
            }
            onAbrirRegistro={(codigo) => {
              setAberto(null)
              nav.push('registroDetalhe', { codigo })
            }}
          >
            <div className="equip-actions">
              <SoConsulta />
              {pode('registrar') && (
              <>
              <motion.button
                type="button"
                className="btn btn-yellow"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  registrarInspecao(equip.id)
                  navigator.vibrate?.(25)
                  toast(`Inspeção de ${equip.id} registrada no histórico.`)
                }}
              >
                <ClipboardCheck size={20} /> Inspecionei: está em ordem
              </motion.button>
              <motion.button
                type="button"
                className="btn btn-ghost"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  const { id } = equip
                  setAberto(null)
                  nav.push('registro', { equipamento: id }, 'modal')
                }}
              >
                <AlertTriangle size={20} /> Encontrei um problema
              </motion.button>
              </>
              )}
              <div className="ficha-actions">
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    const { andar, id } = equip
                    setAberto(null)
                    nav.push('planta', { andar, foco: id })
                  }}
                >
                  <MapIcon size={15} /> Ver na planta
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={async () => {
                    try {
                      await imprimirEtiquetas([equip], 'grande')
                    } catch {
                      toast('Não foi possível gerar a etiqueta.', 'erro')
                    }
                  }}
                >
                  <Printer size={15} /> Imprimir QR code
                </button>
              </div>
            </div>
          </FichaEquipamento>
        )}
      </BottomSheet>
    </div>
  )
}
