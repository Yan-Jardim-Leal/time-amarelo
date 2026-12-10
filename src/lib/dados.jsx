import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useToast } from '../components/Toast'
import {
  HOJE,
  equipamentosIniciais,
  pendenciasIniciais,
  sequenciaInicial,
  somarMeses,
  tipos,
} from '../data/mock'

/*
 * Estado do registo: equipamentos, pendências, registos emitidos e fila offline.
 * Tudo vai para o localStorage, por isso registar funciona sem rede (RNF02): o registo
 * fica "por enviar" e sincroniza sozinho quando a ligação volta.
 */

const KEY = 'sa:dados:v1'
const DadosContext = createContext(null)

export function useDados() {
  return useContext(DadosContext)
}

function carregar() {
  try {
    const bruto = JSON.parse(localStorage.getItem(KEY))
    if (bruto?.equipamentos) return bruto
  } catch {
    // sem dados guardados
  }
  return {
    equipamentos: equipamentosIniciais,
    pendencias: pendenciasIniciais,
    registos: [],
    sequencia: sequenciaInicial,
  }
}

const numero = (rs, n) => `${rs}-${HOJE.slice(0, 4)}-${String(n).padStart(3, '0')}`

export function DadosProvider({ children }) {
  const toast = useToast()
  const [dados, setDadosState] = useState(carregar)
  const ref = useRef(dados)
  // A ref acompanha o estado para o registo ser calculado de forma síncrona e previsível
  const setDados = useCallback((f) => {
    ref.current = typeof f === 'function' ? f(ref.current) : f
    setDadosState(ref.current)
  }, [])
  const [semRede, setSemRede] = useState(false)
  const [rede, setRede] = useState(() => navigator.onLine)

  useEffect(() => {
    const on = () => setRede(true)
    const off = () => setRede(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(dados))
    } catch {
      // sem armazenamento: segue só em memória
    }
  }, [dados])

  const online = rede && !semRede
  const porEnviar = dados.registos.filter((r) => !r.enviado).length

  // Volta a rede: a fila é enviada sem o utilizador fazer nada
  useEffect(() => {
    if (!online || porEnviar === 0) return
    const id = setTimeout(() => {
      setDados((d) => ({ ...d, registos: d.registos.map((r) => ({ ...r, enviado: true })) }))
      toast(porEnviar === 1 ? '1 registo enviado.' : `${porEnviar} registos enviados.`)
    }, 1200)
    return () => clearTimeout(id)
  }, [online, porEnviar, toast, setDados])

  /*
   * Cria o registo já preenchido (RF04). Devolve o que foi gerado para a tela de confirmação.
   * p: { equipId?, acao: 'anomalia' | 'manutencao', natureza?, texto, incendio?, foto?, visitante? }
   */
  const registar = useCallback(
    (p) => {
      let resultado
      const d = ref.current
      {
        const equip = d.equipamentos.find((e) => e.id === p.equipId)
        const natureza = equip ? tipos[equip.tipo].natureza : p.natureza
        const seq = { ...d.sequencia }
        const emitir = (rs) => {
          seq[rs] = (seq[rs] || 0) + 1
          return { rs, id: numero(rs, seq[rs]) }
        }

        const quando = new Date().toISOString()
        const registos = [...d.registos]
        let pendencias = d.pendencias
        let equipamentos = d.equipamentos
        const muda = (id, campos) =>
          (equipamentos = equipamentos.map((e) => (e.id === id ? { ...e, ...campos } : e)))
        const extras = []

        if (p.acao === 'anomalia') {
          const rs = p.incendio ? 'RS7' : natureza === 'seguranca' ? 'RS3' : 'RS2'
          const novo = emitir(rs)
          const aConfirmar = !!p.visitante
          registos.push({ ...novo, equipId: p.equipId, texto: p.texto, quando, enviado: online, foto: !!p.foto })
          // Anomalia nunca nasce fechada (RN04); reporte sem conta espera validação (RN06)
          pendencias = [
            ...pendencias,
            {
              id: novo.id,
              rs,
              equipId: p.equipId,
              titulo: p.texto,
              aberta: HOJE,
              critica: !!p.incendio,
              estado: aConfirmar ? 'a-confirmar' : 'aberta',
              autor: p.visitante ? 'Visitante' : 'Você',
            },
          ]
          if (p.incendio && p.equipId) {
            // RS7 com extintor usado: fora de serviço e pendência de recarga (RF22, RN10)
            const recarga = emitir('RS5')
            pendencias = [
              ...pendencias,
              {
                id: recarga.id,
                rs: 'RS5',
                equipId: p.equipId,
                titulo: 'Recarga ou substituição',
                aberta: HOJE,
                critica: true,
                estado: 'aberta',
                autor: 'Automático',
              },
            ]
            extras.push('Pendência de recarga aberta')
            muda(p.equipId, { estado: 'fora' })
          } else if (p.equipId && !aConfirmar) {
            muda(p.equipId, { estado: 'anomalia' })
          }
          resultado = { numero: novo.id, rs, extras, aConfirmar }
        } else {
          const rs = natureza === 'seguranca' ? 'RS5' : 'RS4'
          const novo = emitir(rs)
          registos.push({ ...novo, equipId: p.equipId, texto: p.texto, quando, enviado: online, foto: !!p.foto })
          let proxima
          if (equip) {
            // Próxima data pela periodicidade da operação (RN07)
            proxima = somarMeses(HOJE, tipos[equip.tipo].meses)
            muda(equip.id, { proxima, estado: 'ok' })
            // Só a evidência fecha a pendência (RN05): sem foto da folha, fica aberta
            if (p.foto) {
              pendencias = pendencias.map((x) =>
                x.equipId === equip.id && x.estado === 'aberta' && x.titulo === 'Manutenção vencida'
                  ? { ...x, estado: 'fechada', fechada: HOJE, como: 'Manutenção registada' }
                  : x,
              )
            }
          }
          resultado = { numero: novo.id, rs, extras, proxima, semFolha: !p.foto }
        }

        setDados({ ...d, registos, pendencias, equipamentos, sequencia: seq })
      }
      return { ...resultado, offline: !online }
    },
    [online, setDados],
  )

  const fechar = useCallback(
    (id, como) => {
    setDados((d) => ({
      ...d,
      pendencias: d.pendencias.map((p) =>
        p.id === id ? { ...p, estado: 'fechada', fechada: HOJE, como } : p,
      ),
      equipamentos: d.equipamentos.map((e) => {
        const p = d.pendencias.find((x) => x.id === id)
        return p && e.id === p.equipId && e.estado !== 'vencido' ? { ...e, estado: 'ok' } : e
      }),
    }))
    },
    [setDados],
  )

  const validar = useCallback(
    (id, aceitar) => {
    setDados((d) => ({
      ...d,
      pendencias: d.pendencias.flatMap((p) =>
        p.id !== id ? [p] : aceitar ? [{ ...p, estado: 'aberta' }] : [],
      ),
    }))
    },
    [setDados],
  )

  const reiniciar = useCallback(() => setDados(carregarPadrao()), [setDados])

  const valor = useMemo(
    () => ({ ...dados, online, semRede, setSemRede, porEnviar, registar, fechar, validar, reiniciar }),
    [dados, online, semRede, porEnviar, registar, fechar, validar, reiniciar],
  )

  return <DadosContext.Provider value={valor}>{children}</DadosContext.Provider>
}

function carregarPadrao() {
  return {
    equipamentos: equipamentosIniciais,
    pendencias: pendenciasIniciais,
    registos: [],
    sequencia: sequenciaInicial,
  }
}
