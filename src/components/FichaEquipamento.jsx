import { motion } from 'motion/react'
import { CalendarCheck, ClipboardCheck, FilePlus2, FileText, Pencil, PlusCircle } from 'lucide-react'
import { ondeFica, statusDe } from '../lib/elementos-store'
import ListaOperacoes from './Operacoes'
import { etapaAtual, finalizado, useRegistros } from '../lib/registros-store'
import { corDoTipo } from '../lib/cores'
import { dataHoraBR } from '../lib/formatar'
import { RS, rotuloRS } from '../data/registros'

const STATUS = { ok: ['Em dia', 'pill-ok'], pendente: ['Atenção', 'pill-warn'], vencido: ['Vencido', 'pill-red'] }

const ICONES = { cadastro: PlusCircle, edicao: Pencil, inspecao: ClipboardCheck, manutencao: CalendarCheck, registro: FilePlus2 }

/**
 * Ficha de um equipamento ou instalação: dados, prazos e o histórico completo
 * (cadastro, inspeções e manutenções do próprio item, mais os registros RS que o citam).
 * As ações ficam a cargo de quem usa (children).
 */
export default function FichaEquipamento({ el, onAbrirRegistro, onRegistrarOperacao, children }) {
  const st = statusDe(el)
  // Registros que já geraram um evento de operação aparecem só pelo evento (que diz mais)
  const comEvento = new Set((el.historico || []).map((h) => h.registro).filter(Boolean))
  const registros = useRegistros().filter((r) => r.itens.includes(el.id) && !comEvento.has(r.codigo))

  const linha = [
    ...(el.historico || []).map((h, i) => ({ ...h, chave: `h${i}` })),
    ...registros.map((r) => ({
      tipo: 'registro',
      em: r.criadoEm,
      por: r.autor,
      texto: RS[r.rs].titulo,
      chave: r.codigo,
      reg: r,
    })),
  ].sort((a, b) => b.em.localeCompare(a.em))

  return (
    <div className="equip">
      <div className="equip-head">
        <div>
          <p className="equip-type">
            <span className="pin-dot pin-dot-static" style={{ '--cor': corDoTipo(el.tipo) }} /> {el.tipo}
          </p>
          <h2 className="display equip-id">{el.id}</h2>
        </div>
        <span className={`pill ${STATUS[st][1]}`}>{STATUS[st][0]}</span>
      </div>
      {el.detalhe && <p className="equip-detail">{el.detalhe}</p>}
      <dl className="equip-grid">
        <div>
          <dt>Local</dt>
          <dd>{ondeFica(el)}</dd>
        </div>
      </dl>

      {children && <div className="ficha-acoes-top">{children}</div>}

      <h3 className="section-title">Operações de manutenção</h3>
      <ListaOperacoes operacoes={el.operacoes} onRegistrar={onRegistrarOperacao} />


      <h3 className="section-title">Histórico do equipamento</h3>
      {linha.length === 0 ? (
        <p className="panel-muted">Nada registrado ainda.</p>
      ) : (
        <ol className="mov-list eq-hist">
          {linha.map((h, i) => {
            const Icone = ICONES[h.tipo] || ClipboardCheck
            return (
              <motion.li
                key={h.chave}
                className={`mov eq-hist-${h.tipo}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.03 }}
              >
                <span className="mov-ico">
                  <Icone size={15} />
                </span>
                {h.reg ? (
                  <button type="button" className="mov-text eq-hist-reg" onClick={() => onAbrirRegistro?.(h.reg.codigo)}>
                    <span>
                      <span className="rs-badge rs-badge-mini">{rotuloRS(h.reg.rs)}</span> {h.texto}
                    </span>
                    <span className="mov-meta">
                      {h.reg.codigo}, {dataHoraBR(h.em)}, {h.por}.{' '}
                      <strong className={finalizado(h.reg) ? 'sig-ok' : 'sig-wait'}>{finalizado(h.reg) ? 'Finalizado' : `Pendente: ${etapaAtual(h.reg).nome.toLowerCase()}`}</strong>
                    </span>
                  </button>
                ) : (
                  <span className="mov-text">
                    <span>{h.texto}</span>
                    {h.registro && <RelatorioCompartilhado h={h} onAbrir={onAbrirRegistro} />}
                    <span className="mov-meta">
                      {dataHoraBR(h.em)}, {h.por}
                    </span>
                  </span>
                )}
              </motion.li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

/* Uma operação feita aponta para o registro que guarda o relatório; os outros itens do mesmo relatório aparecem juntos */
function RelatorioCompartilhado({ h, onAbrir }) {
  const outros = h.junto?.length || 0
  return (
    <button type="button" className="mov-relatorio link-btn link-left" onClick={() => onAbrir?.(h.registro)}>
      <FileText size={13} />
      {h.relatorio ? `Relatório ${h.relatorio} no ${h.registro}` : `Registro ${h.registro}`}
      {outros > 0 && `, junto com ${outros === 1 ? h.junto[0] : `mais ${outros} itens`}`}
    </button>
  )
}
