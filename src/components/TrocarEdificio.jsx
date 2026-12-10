import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Building2, Check, ChevronDown, Plus, Trash2 } from 'lucide-react'
import BottomSheet from './BottomSheet'
import { useToast } from './Toast'
import { novoEdificio, removerEdificio, trocarEdificio, useEdificios } from '../lib/edificios'
import { identificacao, useMAP } from '../lib/map-store'
import { usePermissoes } from '../lib/cargos'
import { dataHoraBR } from '../lib/formatar'

/**
 * Nome do edifício aberto, que abre a lista para trocar de edifício.
 * `variante`: 'home' (texto no cabeçalho) ou 'botao' (botão largo, na tela Empresa).
 */
export default function TrocarEdificio({ variante = 'home' }) {
  useMAP() // o nome acompanha o MAP
  const [aberto, setAberto] = useState(false)
  const { lista } = useEdificios()
  const nome = identificacao().nome
  return (
    <>
      {variante === 'home' ? (
        <button type="button" className="edificio-btn" onClick={() => setAberto(true)} aria-label={`Edifício: ${nome}. Trocar de edifício`}>
          <span>{nome}</span>
          <ChevronDown size={16} aria-hidden />
        </button>
      ) : (
        <button type="button" className="btn btn-ghost" onClick={() => setAberto(true)}>
          <Building2 size={20} /> {lista.length > 1 ? `Trocar de edifício (${lista.length})` : 'Adicionar outro edifício'}
        </button>
      )}
      <BottomSheet open={aberto} onClose={() => setAberto(false)} label="Edifícios">
        {aberto && <Lista onFechar={() => setAberto(false)} />}
      </BottomSheet>
    </>
  )
}

function Lista({ onFechar }) {
  const toast = useToast()
  const { ativo, lista } = useEdificios()
  const { pode } = usePermissoes()
  const [trocando, setTrocando] = useState(null) // id para onde vai
  const [criando, setCriando] = useState(false)
  const [nome, setNome] = useState('')
  const [removendo, setRemovendo] = useState(null)
  const [erro, setErro] = useState('')
  const atual = identificacao().nome

  async function trocar(id) {
    setErro('')
    setTrocando(id)
    try {
      await trocarEdificio(id) // recarrega o app
    } catch (e) {
      setTrocando(null)
      setErro(e.message || 'Não foi possível trocar de edifício.')
    }
  }

  async function criar() {
    if (!nome.trim()) return setErro('Dê um nome ao edifício.')
    setErro('')
    setTrocando('novo')
    try {
      await novoEdificio(nome)
    } catch (e) {
      setTrocando(null)
      setErro(e.message || 'Não foi possível criar o edifício.')
    }
  }

  async function remover(id, nomeEd) {
    if (removendo !== id) return setRemovendo(id)
    await removerEdificio(id)
    setRemovendo(null)
    toast(`${nomeEd} removido deste aparelho.`)
  }

  return (
    <div className="edificios">
      <span className="atos-ico" aria-hidden>
        <Building2 size={22} />
      </span>
      <h2 className="display sheet-title">Edifícios</h2>
      <p className="panel-muted">Cada edifício tem os próprios registros, equipamentos, plantas, MAP e prazos. Os cargos das pessoas valem para todos.</p>

      <ul className="edificios-lista">
        {lista.map((e) => {
          const eAtivo = e.id === ativo
          const nomeEd = eAtivo ? atual : e.nome
          return (
            <li key={e.id} className={eAtivo ? 'edificio edificio-on' : 'edificio'}>
              <button type="button" className="edificio-linha" disabled={eAtivo || !!trocando} onClick={() => trocar(e.id)}>
                <span className="edificio-ico" aria-hidden>
                  {trocando === e.id ? <span className="spinner spinner-sm" /> : eAtivo ? <Check size={18} strokeWidth={3} /> : <Building2 size={18} />}
                </span>
                <span className="edificio-txt">
                  <strong>{nomeEd}</strong>
                  <span>{eAtivo ? 'Aberto agora' : trocando === e.id ? `Guardando ${atual} e abrindo este` : e.atualizadoEm ? `Guardado em ${dataHoraBR(e.atualizadoEm)}` : 'Ainda sem dados'}</span>
                </span>
              </button>
              {!eAtivo && pode('edificio') && !trocando && (
                <button
                  type="button"
                  className={removendo === e.id ? 'chip chip-danger chip-on' : 'icon-btn'}
                  aria-label={`Remover ${nomeEd}`}
                  onClick={() => remover(e.id, nomeEd)}
                >
                  <Trash2 size={16} />
                  {removendo === e.id && ' Toque de novo para remover'}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {pode('edificio') && (
        <AnimatePresence initial={false} mode="wait">
          {criando ? (
            <motion.div key="form" className="edificio-novo" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <div className="field">
                <label htmlFor="edificio-nome">Nome do edifício</label>
                <input
                  id="edificio-nome"
                  className="input"
                  placeholder="Ex.: Escola Básica de Fátima"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && criar()}
                />
              </div>
              <p className="panel-muted">Ele abre vazio, no primeiro acesso: dados à mão, MAP ou pranchas. {atual} fica guardado e volta quando você trocar.</p>
              <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={criar} disabled={!!trocando}>
                {trocando === 'novo' ? <span className="spinner spinner-sm" /> : <Plus size={18} />} Criar e abrir
              </motion.button>
            </motion.div>
          ) : (
            <motion.button key="add" type="button" className="btn btn-ghost" onClick={() => setCriando(true)} disabled={!!trocando}>
              <Plus size={18} /> Adicionar edifício
            </motion.button>
          )}
        </AnimatePresence>
      )}

      {erro && <p className="form-error">{erro}</p>}
      <button type="button" className="link-btn" onClick={onFechar} disabled={!!trocando}>
        Continuar em {atual}
      </button>
    </div>
  )
}
