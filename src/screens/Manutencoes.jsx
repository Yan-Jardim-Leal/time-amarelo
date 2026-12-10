import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BellRing, CalendarClock, Check, ChevronRight, Mail, MessageSquareWarning, Pencil, RotateCcw, Scale } from 'lucide-react'
import TopBar from '../components/TopBar'
import BottomSheet from '../components/BottomSheet'
import { useToast } from '../components/Toast'
import { AlertasEditor, PerfisChips, rotuloDias } from '../components/AlertasEditor'
import ListaOperacoes, { Ciclo, registrarOperacaoDe } from '../components/Operacoes'
import { useNav } from '../lib/navigation'
import {
  diasAte,
  ondeFica,
  responsaveisDe,
  salvarConfigAlertas,
  salvarElemento,
  statusDe,
  statusOp,
  useConfigAlertas,
  useElementos,
} from '../lib/elementos-store'
import { dispararAlertas, limparLogAlertas, textoAlerta, useLogAlertas } from '../lib/alertas'
import { dataHoraBR } from '../lib/formatar'
import { formatarData } from '../data/mock'
import { periodo } from '../data/operacoes'
import { concluirPrazo, usePrazos } from '../lib/prazos'
import { usePermissoes } from '../lib/cargos'
import SoConsulta from '../components/SoConsulta'

const GRUPOS = [
  { id: 'vencidas', nome: 'Vencidas', teste: (d) => d < 0 },
  { id: 'mes', nome: 'Próximos 30 dias', teste: (d) => d >= 0 && d <= 30 },
  { id: 'trimestre', nome: 'De 31 a 90 dias', teste: (d) => d > 30 && d <= 90 },
  { id: 'depois', nome: 'Mais adiante', teste: (d) => d > 90 },
]

function quando(d) {
  if (!Number.isFinite(d)) return 'Sem data'
  if (d < 0) return `venceu há ${-d} ${-d === 1 ? 'dia' : 'dias'}`
  if (d === 0) return 'vence hoje'
  if (d <= 60) return `em ${d} ${d === 1 ? 'dia' : 'dias'}`
  const meses = Math.round(d / 30.4)
  return meses < 24 ? `em ${meses} meses` : `em ${Math.round(meses / 12)} anos`
}

export default function Manutencoes() {
  const nav = useNav()
  const todos = useElementos()
  const config = useConfigAlertas()
  const [aberto, setAberto] = useState(null)
  const [aba, setAba] = useState('agenda')
  const sel = aberto && todos.find((e) => e.id === aberto)

  // Uma linha por operação: cada uma vence no próprio ciclo
  const comData = todos
    .flatMap((el) => (el.operacoes || []).filter((op) => op.proxima).map((op) => ({ el, op, d: diasAte(op.proxima) })))
    .sort((a, b) => a.d - b.d)
  const contagem = (st) => comData.filter((x) => statusOp(x.op) === st).length

  return (
    <div className="screen manut">
      <TopBar title="Manutenções" />

      <div className="manut-inner">
        <div className="manut-resumo">
          <div className="resumo-item resumo-red">
            <strong>{contagem('vencido')}</strong>
            <span>{contagem('vencido') === 1 ? 'vencida' : 'vencidas'}</span>
          </div>
          <div className="resumo-item resumo-warn">
            <strong>{contagem('pendente')}</strong>
            <span>perto de vencer</span>
          </div>
          <div className="resumo-item resumo-ok">
            <strong>{contagem('ok')}</strong>
            <span>em dia</span>
          </div>
        </div>

        <div className="segmented segmented-inline segmented-3" role="tablist">
          {[
            ['agenda', 'Agenda'],
            ['alertas', 'Alertas'],
            ['enviados', 'Enviados'],
          ].map(([id, nome]) => (
            <button key={id} type="button" role="tab" aria-selected={aba === id} className="seg-btn" onClick={() => setAba(id)}>
              {aba === id && <motion.span layoutId="manut-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 450, damping: 36 }} />}
              <span className="seg-label">{nome}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={aba}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
          >
            {aba === 'agenda' && (
              <div className="manut-grupos">
                <PrazosLegais onAbrir={(codigo) => nav.push('registroDetalhe', { codigo })} />
                {GRUPOS.map((g) => {
                  const itens = comData.filter((x) => g.teste(x.d))
                  if (!itens.length) return null
                  return (
                    <section key={g.id}>
                      <h3 className={`section-title grupo-${g.id}`}>
                        {g.nome} <span className="seg-count">{itens.length}</span>
                      </h3>
                      <ul className="eq-list eq-list-flat">
                        {itens.map(({ el, op, d }) => (
                          <li key={`${el.id}:${op.id}`}>
                            <button type="button" className={`eq-row manut-row manut-${statusOp(op)}`} onClick={() => setAberto(el.id)}>
                              <span className="manut-date">
                                <strong>{formatarData(op.proxima).slice(0, 5)}</strong>
                                <span>{op.proxima.slice(0, 4)}</span>
                              </span>
                              <span className="eq-main">
                                <strong>
                                  {el.id} <span className="pick-type">{el.tipo}</span>
                                </strong>
                                <span className="manut-op">{op.nome}</span>
                                <Ciclo op={op} />
                                <span className="eq-next">
                                  {quando(d)}, {periodo(op.periodicidade)}
                                  {op.referencia ? `, ${op.referencia}` : ''}
                                </span>
                              </span>
                              <ChevronRight size={18} className="eq-chev" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )
                })}
              </div>
            )}

            {aba === 'alertas' && <ConfigAlertas config={config} />}
            {aba === 'enviados' && <Enviados />}
          </motion.div>
        </AnimatePresence>
      </div>

      <BottomSheet open={!!sel} onClose={() => setAberto(null)} label="Manutenção do item">
        {sel && <FichaManutencao el={sel} config={config} onFechar={() => setAberto(null)} />}
      </BottomSheet>
    </div>
  )
}

/* ---------- Prazos legais agendados pelos atos em cadeia ---------- */

function PrazosLegais({ onAbrir }) {
  const toast = useToast()
  const abertos = usePrazos()
    .filter((p) => !p.feito)
    .sort((a, b) => a.data.localeCompare(b.data))
  if (!abertos.length) return null
  return (
    <section>
      <h3 className="section-title">
        Prazos legais <span className="seg-count">{abertos.length}</span>
      </h3>
      <ul className="eq-list eq-list-flat">
        {abertos.map((p) => {
          const d = diasAte(p.data)
          const st = d < 0 ? 'vencido' : d <= 30 ? 'pendente' : 'ok'
          return (
            <li key={p.id} className={`eq-row manut-row manut-${st} prazo-row`}>
              <span className="manut-date">
                <strong>{formatarData(p.data).slice(0, 5)}</strong>
                <span>{p.data.slice(0, 4)}</span>
              </span>
              <span className="eq-main">
                <strong>
                  <CalendarClock size={14} /> {p.titulo}
                </strong>
                <span>
                  {quando(d)}. Agendado por{' '}
                  <button type="button" className="link-btn prazo-origem" onClick={() => onAbrir(p.origem)}>
                    {p.origem}
                  </button>
                </span>
                <span className="eq-next">
                  <Scale size={12} /> {p.base}
                </span>
              </span>
              <button
                type="button"
                className="chip"
                aria-label={`Marcar ${p.titulo} como cumprido`}
                onClick={() => {
                  concluirPrazo(p.id)
                  toast(`${p.titulo}: cumprido.`)
                }}
              >
                <Check size={14} /> Cumprido
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------- Configuração padrão dos alertas ---------- */

function ConfigAlertas({ config }) {
  const toast = useToast()
  const { pode } = usePermissoes()
  const [permissao, setPermissao] = useState(typeof Notification === 'undefined' ? 'indisponivel' : Notification.permission)

  return (
    <div className="manut-config">
      <SoConsulta acao="edificio" texto="Só o responsável e o delegado de segurança mudam os avisos padrão." />
      <fieldset className="so-leitura" disabled={!pode('edificio')}>
      <section className="panel">
        <h3 className="section-title">Avisar antes do vencimento</h3>
        <p className="panel-muted">Vale para todos os itens que usam o padrão. Cada item pode ter os próprios avisos.</p>
        <AlertasEditor dias={config.dias} onChange={(dias) => salvarConfigAlertas({ dias })} />
        <button type="button" className="link-btn link-left" onClick={() => salvarConfigAlertas({ dias: [60, 30, 15, 7] })}>
          <RotateCcw size={14} /> Voltar para 2 meses, 1 mês, 15 e 7 dias
        </button>
      </section>

      <section className="panel">
        <h3 className="section-title">Quem recebe por padrão</h3>
        <PerfisChips selecionados={config.responsaveis} onChange={(responsaveis) => salvarConfigAlertas({ responsaveis })} />
      </section>

      <section className="panel">
        <h3 className="section-title">Como avisar</h3>
        <label className="toggle">
          <input type="checkbox" checked={config.popup} onChange={(e) => salvarConfigAlertas({ popup: e.target.checked })} />
          <span>
            <strong>Pop-up no app</strong>
            <span>Aparece ao abrir o app e quando um prazo é alcançado.</span>
          </span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={config.email} onChange={(e) => salvarConfigAlertas({ email: e.target.checked })} />
          <span>
            <strong>E-mail para os responsáveis</strong>
            <span>Um e-mail para cada responsável do item.</span>
          </span>
        </label>
        {permissao === 'default' && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              const r = await Notification.requestPermission()
              setPermissao(r)
              toast(r === 'granted' ? 'Notificações ativadas.' : 'O navegador não liberou as notificações.', r === 'granted' ? 'ok' : 'erro')
            }}
          >
            <BellRing size={18} /> Ativar notificações do navegador
          </button>
        )}
        {permissao === 'granted' && <p className="panel-muted">Notificações do navegador ativadas.</p>}
        {permissao === 'denied' && <p className="panel-muted">As notificações estão bloqueadas nas configurações do navegador.</p>}
      </section>
      </fieldset>
    </div>
  )
}

/* ---------- Histórico de avisos ---------- */

function Enviados() {
  const log = useLogAlertas()
  const toast = useToast()
  if (!log.length) return <p className="reg-empty">Nenhum aviso disparado ainda.</p>
  return (
    <div className="enviados">
      <p className="panel-muted">Os e-mails ficam registrados aqui. O envio de verdade começa quando o servidor de e-mail estiver ligado.</p>
      <ul className="hist-anexos enviados-list">
        {log.map((a) => (
          <li key={a.chave + a.em} className="enviado">
            <span className={`enviado-ico ${a.dias < 0 ? 'enviado-red' : ''}`}>
              <MessageSquareWarning size={16} />
            </span>
            <span className="enviado-text">
              <strong>{textoAlerta(a)}</strong>
              <span>
                {dataHoraBR(a.em)}, {a.limiar > 0 ? `aviso de ${rotuloDias(a.limiar)} antes` : a.dias < 0 ? 'aviso de atraso' : 'aviso de vencimento'}
                {a.popup ? ', pop-up' : ''}
              </span>
              {a.emails.map((m) => (
                <span key={m.email} className="enviado-mail">
                  <Mail size={12} /> {m.nome} ({m.email})
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="link-btn"
        onClick={() => {
          limparLogAlertas()
          const n = dispararAlertas().length
          toast(n ? `${n} avisos disparados de novo.` : 'Nenhum aviso para disparar.')
        }}
      >
        Limpar e disparar de novo (demonstração)
      </button>
    </div>
  )
}

/* ---------- Ficha de manutenção de um item ---------- */

function FichaManutencao({ el, config, onFechar }) {
  const nav = useNav()
  const { pode } = usePermissoes()
  const st = statusDe(el)

  return (
    <div className="equip">
      <div className="equip-head">
        <div>
          <p className="equip-type">{el.tipo}</p>
          <h2 className="display equip-id">{el.id}</h2>
        </div>
        <span className={`pill ${st === 'vencido' ? 'pill-red' : st === 'pendente' ? 'pill-warn' : 'pill-ok'}`}>
          {st === 'vencido' ? 'Em atraso' : st === 'pendente' ? 'Atenção' : 'Em dia'}
        </span>
      </div>
      <p className="equip-detail">{ondeFica(el)}</p>

      <h3 className="section-title">Operações</h3>
      <ListaOperacoes
        operacoes={el.operacoes}
        onRegistrar={
          pode('registrar')
            ? (op) => {
                onFechar()
                registrarOperacaoDe(nav, el, op)
              }
            : undefined
        }
      />

      <h3 className="section-title">Avisos deste item</h3>
      <fieldset className="so-leitura" disabled={!pode('equipamentos')}>
      <label className="toggle">
        <input type="checkbox" checked={el.alertas === null} onChange={(e) => salvarElemento({ ...el, alertas: e.target.checked ? null : [...config.dias] })} />
        <span>
          <strong>Usar o padrão</strong>
          <span>{config.dias.map(rotuloDias).join(', ')} antes</span>
        </span>
      </label>
      {el.alertas !== null && <AlertasEditor dias={el.alertas} onChange={(dias) => salvarElemento({ ...el, alertas: dias })} />}

      <span className="field-label">Responsáveis</span>
      <PerfisChips selecionados={el.responsaveis} onChange={(responsaveis) => salvarElemento({ ...el, responsaveis })} />
      <span className="panel-muted">Recebem: {responsaveisDe(el).join(', ')}</span>
      </fieldset>

      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          onFechar()
          nav.push('equipamentoForm', { id: el.id })
        }}
      >
        <Pencil size={16} /> {pode('equipamentos') ? 'Editar cadastro e operações' : 'Ver cadastro e operações'}
      </button>
    </div>
  )
}
