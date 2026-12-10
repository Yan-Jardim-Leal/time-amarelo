import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DatabaseBackup, Download, FileUp, Share2, TriangleAlert } from 'lucide-react'
import TopBar from '../components/TopBar'
import SoConsulta from '../components/SoConsulta'
import { useToast } from '../components/Toast'
import { gerarBackup, lerBackup, nomeDoBackup, restaurarBackup, resumoAtual, ultimoBackup } from '../lib/backup'
import { baixar, compartilhar, podeCompartilhar } from '../lib/exportar'
import { usePermissoes } from '../lib/cargos'
import { identificacao } from '../lib/map-store'
import { dataHoraBR, haQuanto } from '../lib/formatar'

/**
 * Backup: baixa um arquivo com tudo o que o app guarda neste aparelho e restaura a partir dele.
 * Baixar: quem pode exportar (inclui o consultor). Restaurar: só o responsável de segurança.
 */
export default function Backup() {
  const toast = useToast()
  const { pode } = usePermissoes()
  const [resumo, setResumo] = useState(null)
  const [ultimo, setUltimo] = useState(() => ultimoBackup())
  const [gerando, setGerando] = useState(null) // [feitos, total]
  const [pronto, setPronto] = useState(null) // { blob, nome }

  useEffect(() => {
    resumoAtual().then(setResumo)
  }, [])

  async function gerar() {
    setGerando([0, 0])
    try {
      const blob = await gerarBackup({ onProgresso: (a, b) => setGerando([a, b]) })
      const nome = nomeDoBackup()
      setPronto({ blob, nome })
      setUltimo(ultimoBackup())
      baixar(blob, nome)
      toast('Backup baixado. Guarde o arquivo fora deste aparelho.')
    } catch {
      toast('Não foi possível gerar o backup.', 'erro')
    } finally {
      setGerando(null)
    }
  }

  const dias = diasDesde(ultimo)
  const mb = pronto ? (pronto.blob.size / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : null

  return (
    <div className="screen backup">
      <TopBar title="Backup" />
      <div className="backup-inner">
        <section className="panel">
          <div className="backup-head">
            <span className="atos-ico" aria-hidden>
              <DatabaseBackup size={22} />
            </span>
            <div>
              <h3 className="section-title">Guardar uma cópia de tudo</h3>
              <span className={ultimo && dias < 7 ? 'pill pill-ok' : 'pill pill-warn'}>{ultimo ? `Último backup ${haQuanto(ultimo)}` : 'Nenhum backup ainda'}</span>
            </div>
          </div>
          <p className="panel-muted">
            O backup é do edifício aberto ({identificacao().nome}); para guardar outro, troque de edifício antes. Os dados ficam só neste aparelho até existir um servidor. O backup junta registros, lixeira, equipamentos, operações, prazos, MAP, cargos, plantas e todas as fotos e anexos
            num arquivo para guardar fora daqui.
          </p>

          {resumo && (
            <ul className="backup-itens">
              {resumo.itens.map((it) => (
                <li key={it.chave}>
                  <span>{it.nome}</span>
                  <strong>{it.n ?? 'sim'}</strong>
                </li>
              ))}
              <li>
                <span>Plantas, fotos e anexos</span>
                <strong>{resumo.arquivos}</strong>
              </li>
            </ul>
          )}

          {pode('exportar') ? (
            <>
              <motion.button type="button" className="btn btn-primary" whileTap={{ scale: 0.97 }} onClick={gerar} disabled={!!gerando}>
                {gerando ? (
                  <>
                    <span className="spinner spinner-sm" /> {gerando[1] ? `Juntando arquivos ${gerando[0]} de ${gerando[1]}` : 'Preparando'}
                  </>
                ) : (
                  <>
                    <Download size={18} /> Baixar backup
                  </>
                )}
              </motion.button>
              {pronto && (
                <p className="panel-muted">
                  {pronto.nome}, {mb} MB.{' '}
                  {podeCompartilhar(pronto.blob, pronto.nome) && (
                    <button type="button" className="link-btn link-left backup-share" onClick={() => compartilhar(pronto.blob, pronto.nome, 'Backup do Vigora')}>
                      <Share2 size={14} /> Enviar para outro lugar
                    </button>
                  )}
                </p>
              )}
            </>
          ) : (
            <SoConsulta acao="exportar" texto="O seu cargo não baixa backups." />
          )}
        </section>

        <Restaurar podeRestaurar={pode('restaurar')} />
      </div>
    </div>
  )
}

// Dias desde o último backup (null se nunca houve)
function diasDesde(iso) {
  return iso ? Math.floor((new Date().getTime() - new Date(iso).getTime()) / 86400000) : null
}

function Restaurar({ podeRestaurar }) {
  const input = useRef(null)
  const [lido, setLido] = useState(null) // { conteudo, resumo }
  const [erro, setErro] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const [restaurando, setRestaurando] = useState(false)

  async function escolher(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    setErro('')
    setConfirmar(false)
    try {
      setLido(await lerBackup(f))
    } catch (err) {
      setLido(null)
      setErro(err.message)
    }
  }

  async function restaurar() {
    if (!confirmar) return setConfirmar(true)
    setRestaurando(true)
    try {
      await restaurarBackup(lido.conteudo)
      location.reload()
    } catch {
      setRestaurando(false)
      setErro('Não foi possível restaurar. Os dados podem ter ficado incompletos: tente de novo com o mesmo arquivo.')
    }
  }

  return (
    <section className="panel">
      <h3 className="section-title">Restaurar um backup</h3>
      {!podeRestaurar ? (
        <SoConsulta acao="restaurar" texto="Só o responsável de segurança restaura um backup, porque isso substitui todos os dados deste aparelho." />
      ) : (
        <>
          <p className="panel-muted">Substitui os dados deste aparelho pelos do arquivo. Quem está conectado continua conectado.</p>
          <input ref={input} type="file" accept="application/json,.json" className="sr-only" aria-label="Arquivo de backup" onChange={escolher} />
          <button type="button" className="btn btn-ghost" onClick={() => input.current.click()}>
            <FileUp size={18} /> Escolher o arquivo de backup
          </button>
          {erro && <p className="form-error">{erro}</p>}

          <AnimatePresence>
            {lido && (
              <motion.div className="backup-preview" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <strong>{lido.resumo.edificio}</strong>
                <span className="panel-muted">
                  Feito em {dataHoraBR(lido.resumo.criadoEm)} por {lido.resumo.por?.nome} ({lido.resumo.por?.cargo}).
                </span>
                <ul className="backup-itens">
                  {lido.resumo.itens.map((it) => (
                    <li key={it.chave}>
                      <span>{it.nome}</span>
                      <strong>{it.n ?? 'sim'}</strong>
                    </li>
                  ))}
                  <li>
                    <span>Plantas, fotos e anexos</span>
                    <strong>{lido.resumo.arquivos}</strong>
                  </li>
                </ul>
                <p className="excluir-aviso">
                  <TriangleAlert size={14} /> O que está neste aparelho hoje some e fica o que está no arquivo. Baixe um backup antes, se quiser guardar o estado atual.
                </p>
                <motion.button type="button" className={confirmar ? 'btn btn-red' : 'btn btn-primary'} whileTap={{ scale: 0.97 }} onClick={restaurar} disabled={restaurando}>
                  {restaurando ? <span className="spinner spinner-sm" /> : null}
                  {restaurando ? 'Restaurando' : confirmar ? 'Toque de novo para substituir os dados' : 'Restaurar este backup'}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </section>
  )
}
