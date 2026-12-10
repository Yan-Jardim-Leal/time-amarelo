import { motion } from 'motion/react'
import { CalendarCheck, ClipboardCheck, FilePlus2, Pencil, PlusCircle } from 'lucide-react'
import { diasAte, ondeFica, statusDe } from '../lib/elementos-store'
import { etapaAtual, finalizado, useRegistros } from '../lib/registros-store'
import { corDoTipo } from '../lib/cores'
import { dataHoraBR } from '../lib/formatar'
import { formatarData } from '../data/mock'
import { RS, rotuloRS } from '../data/registros'

const STATUS = { ok: ['Em dia', 'pill-ok'], pendente: ['Atenção', 'pill-warn'], vencido: ['Vencido', 'pill-red'] }

const ICONES = { cadastro: PlusCircle, edicao: Pencil, inspecao: ClipboardCheck, manutencao: CalendarCheck, registro: FilePlus2 }

function periodo(m) {
  if (m === 1) return 'todo mês'
  if (m % 12 === 0) return m === 12 ? 'todo ano' : `a cada ${m / 12} anos`
  return `a cada ${m} meses`
}

/**
 * Ficha de um equipamento ou instalação: dados, prazos e o histórico completo
 * (cadastro, inspeções e manutenções do próprio item, mais os registros RS que o citam).
 * As ações ficam a cargo de quem usa (children).
 */
export default function FichaEquipamento({ el, onAbrirRegistro, children }) {
  const st = statusDe(el)
  const d = diasAte(el.proximaManutencao)
  const registros = useRegistros().filter((r) => r.itens.includes(el.id))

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
        <div>
          <dt>Última manutenção</dt>
          <dd>{el.ultimaInspecao ? formatarData(el.ultimaInspecao) : 'Sem registro'}</dd>
        </div>
        <div>
          <dt>Próxima manutenção</dt>
          <dd>
            {el.proximaManutencao ? formatarData(el.proximaManutencao) : 'Sem data'}
            {Number.isFinite(d) && ` (${d < 0 ? `venceu há ${-d} dias` : d === 0 ? 'hoje' : `em ${d} dias`})`}
          </dd>
        </div>
        {el.periodicidade && (
          <div>
            <dt>Periodicidade</dt>
            <dd>{periodo(el.periodicidade)}</dd>
          </div>
        )}
      </dl>

      {children && <div className="ficha-acoes-top">{children}</div>}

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
