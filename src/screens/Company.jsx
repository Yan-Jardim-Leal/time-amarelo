import { motion } from 'motion/react'
import { BookOpen, Building2, ChevronRight, FileUp, LogOut, Phone, ShieldCheck } from 'lucide-react'
import TopBar from '../components/TopBar'
import { useApp } from '../lib/app-context'
import { empresa, formatarData, iniciais } from '../data/mock'
import { statusDe, useElementos } from '../lib/elementos-store'
import { useNav } from '../lib/navigation'
import { useMAP } from '../lib/map-store'
import { MEDIDAS, UTILIZACOES } from '../lib/map'

const CORES = { ok: 'var(--rota)', pendente: 'var(--sinal)', vencido: 'var(--extintor)' }
const NOMES = { ok: 'Em dia', pendente: 'Atenção', vencido: 'Vencido' }

export default function Company() {
  const app = useApp()
  const nav = useNav()
  const equipamentos = useElementos().filter((e) => e.categoria === 'equipamento')
  const total = equipamentos.length
  const contagem = ['ok', 'pendente', 'vencido'].map((s) => ({
    status: s,
    n: equipamentos.filter((e) => statusDe(e) === s).length,
  }))

  return (
    <div className="screen company">
      <TopBar title="Empresa" />

      <div className="company-inner">
        <section className="company-hero">
          <h2 className="display company-name">{empresa.nome}</h2>
          <p className="company-meta">{empresa.razao}</p>
          <p className="company-meta">CNPJ {empresa.cnpj}</p>
          <p className="company-addr">{empresa.endereco}</p>
        </section>

        <section className="panel">
          <div className="avcb">
            <ShieldCheck size={28} color="var(--rota)" />
            <div>
              <p className="panel-strong">{empresa.avcb.numero}</p>
              <p className="panel-muted">Válido até {formatarData(empresa.avcb.validade)}</p>
            </div>
          </div>
        </section>

        <section className="panel">
          <h3 className="section-title">Equipamentos cadastrados: {total}</h3>
          <div className="stack-bar" aria-hidden>
            {contagem.map(({ status, n }, i) => (
              <motion.span
                key={status}
                style={{ flexGrow: n, background: CORES[status], originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.35 + i * 0.12, type: 'spring', stiffness: 160, damping: 22 }}
              />
            ))}
          </div>
          <ul className="legend">
            {contagem.map(({ status, n }) => (
              <li key={status}>
                <span className="legend-swatch" style={{ background: CORES[status] }} />
                {NOMES[status]} <strong>{n}</strong>
              </li>
            ))}
          </ul>
        </section>

        <PainelMAP onImportar={() => nav.push('importarMAP')} />

        <section className="panel">
          <h3 className="section-title">Brigada de incêndio</h3>
          <ul className="people">
            {empresa.brigada.map((p) => (
              <li key={p.nome}>
                <button type="button" className="person-btn" onClick={() => nav.push('perfil', { nome: p.nome })}>
                  <span className="avatar" aria-hidden>
                    {iniciais(p.nome)}
                  </span>
                  <span>
                    <span className="panel-strong">{p.nome}</span>
                    <span className="panel-muted">{p.papel}</span>
                  </span>
                  <ChevronRight size={18} style={{ marginLeft: 'auto' }} />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="company-actions">
          <motion.button
            type="button"
            className="btn btn-ghost"
            whileTap={{ scale: 0.97 }}
            onClick={app.reverTutorial}
          >
            <BookOpen size={20} /> Ver o tutorial de novo
          </motion.button>
          <motion.button type="button" className="btn btn-ghost" whileTap={{ scale: 0.97 }} onClick={app.montarEdificio}>
            <Building2 size={20} /> Montar o edifício a partir do projeto
          </motion.button>
          <motion.button
            type="button"
            className="btn btn-ghost btn-danger-text"
            whileTap={{ scale: 0.97 }}
            onClick={app.sair}
          >
            <LogOut size={20} /> Sair da conta
          </motion.button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Medidas de Autoproteção (MAP) importadas ---------- */

const PERIODO = { 3: 'trimestral', 6: 'semestral', 12: 'anual', 24: 'a cada 2 anos' }

function PainelMAP({ onImportar }) {
  const map = useMAP()
  if (!map) {
    return (
      <section className="panel">
        <h3 className="section-title">Medidas de Autoproteção</h3>
        <p className="panel-muted">Importe o MAP em PDF para registrar o enquadramento, a equipa de segurança e os contactos de emergência.</p>
        <button type="button" className="btn btn-ghost" onClick={onImportar}>
          <FileUp size={18} /> Importar MAP (PDF)
        </button>
      </section>
    )
  }
  const linhas = [
    ['Estabelecimento', map.estabelecimento],
    ['Entidade exploradora', map.entidade],
    ['Utilização-tipo', map.utilizacoes?.map((u) => `UT ${u}, ${UTILIZACOES[u].toLowerCase()}`).join('; ')],
    ['Categoria de risco', map.categoria && `${map.categoria} categoria`],
    ['Efetivo', map.efetivo && `${map.efetivo} pessoas`],
    ['Responsável de segurança', map.responsavel],
    ['Delegado de segurança', map.delegado],
    ['Ponto de encontro', map.pontoEncontro],
    ['Simulacros', map.simulacrosMeses && PERIODO[map.simulacrosMeses]],
  ].filter(([, v]) => v)
  return (
    <section className="panel">
      <h3 className="section-title">Medidas de Autoproteção</h3>
      <dl className="map-dl">
        {linhas.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {map.medidas?.length > 0 && (
        <div className="chips">
          {MEDIDAS.filter((m) => map.medidas.includes(m.id)).map((m) => (
            <span key={m.id} className="chip chip-static">
              <ShieldCheck size={13} /> {m.nome}
            </span>
          ))}
        </div>
      )}
      {map.equipa?.length > 0 && (
        <>
          <span className="field-label">Equipa de segurança</span>
          <ul className="map-equipa">
            {map.equipa.map((e, i) => (
              <li key={i}>
                <span>{e.funcao}</span>
                <strong>{e.nome}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {map.contactos?.length > 0 && (
        <>
          <span className="field-label">Contactos de emergência</span>
          <ul className="map-contactos">
            {map.contactos.map((c, i) => (
              <li key={i}>
                <a href={`tel:${c.telefone.replace(/\s+/g, '')}`}>
                  <Phone size={14} /> <span>{c.nome}</span> <strong>{c.telefone}</strong>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="map-origem">
        De {map.arquivo}, importado em {new Date(map.importadoEm).toLocaleDateString('pt-BR')}.
      </p>
      <button type="button" className="link-btn link-left" onClick={onImportar}>
        <FileUp size={14} /> Importar outro MAP
      </button>
    </section>
  )
}
