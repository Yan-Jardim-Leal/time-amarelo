import { motion } from 'motion/react'
import { BookOpen, Building2, DatabaseBackup, FileUp, Phone, ShieldCheck } from 'lucide-react'
import TopBar from '../components/TopBar'
import SairDaConta from '../components/SairDaConta'
import { useApp } from '../lib/app-context'
import { empresa, formatarData, iniciais, perfis } from '../data/mock'
import { statusDe, useElementos } from '../lib/elementos-store'
import { useNav } from '../lib/navigation'
import { identificacao, useMAP } from '../lib/map-store'
import { CARGOS, ORDEM_CARGOS, PERMISSOES, cargoDe, mudarCargo, useCargos, usePermissoes } from '../lib/cargos'
import { useToast } from '../components/Toast'
import { REGRAS, nomeRS } from '../lib/atos'
import { rotuloRS } from '../data/registros'
import { MEDIDAS, UTILIZACOES } from '../lib/map'
import TrocarEdificio from '../components/TrocarEdificio'

const CORES = { ok: 'var(--rota)', pendente: 'var(--sinal)', vencido: 'var(--extintor)' }
const NOMES = { ok: 'Em dia', pendente: 'Atenção', vencido: 'Vencido' }

export default function Company() {
  useMAP()
  const ident = identificacao()
  const { pode } = usePermissoes()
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
        {/* O edifício aberto: o de exemplo mostra os dados da empresa fictícia; os outros, o que veio do MAP ou do cadastro */}
        <section className="company-hero">
          <h2 className="display company-name">{ident.nome}</h2>
          {ident.razao !== ident.nome && <p className="company-meta">{ident.razao}</p>}
          {ident.documento && <p className="company-meta">{ident.documento}</p>}
          {ident.endereco && <p className="company-addr">{ident.endereco}</p>}
        </section>

        {ident.exemplo && (
          <section className="panel">
            <div className="avcb">
              <ShieldCheck size={28} color="var(--rota)" />
              <div>
                <p className="panel-strong">{empresa.avcb.numero}</p>
                <p className="panel-muted">Válido até {formatarData(empresa.avcb.validade)}</p>
              </div>
            </div>
          </section>
        )}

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

        <PainelMAP onImportar={pode('edificio') ? () => nav.push('importarMAP') : null} />
        <RegrasAtos />

        <PessoasECargos onAbrir={(nome) => nav.push('perfil', { nome })} />

        <div className="company-actions">
          <motion.button
            type="button"
            className="btn btn-ghost"
            whileTap={{ scale: 0.97 }}
            onClick={app.reverTutorial}
          >
            <BookOpen size={20} /> Ver o tutorial de novo
          </motion.button>
          {pode('edificio') && (
            <motion.button type="button" className="btn btn-ghost" whileTap={{ scale: 0.97 }} onClick={app.montarEdificio}>
              <Building2 size={20} /> Montar o edifício de novo (manual, MAP ou pranchas)
            </motion.button>
          )}
          <TrocarEdificio variante="botao" />
          {pode('exportar') && (
            <motion.button type="button" className="btn btn-ghost" whileTap={{ scale: 0.97 }} onClick={() => nav.push('backup')}>
              <DatabaseBackup size={20} /> Backup dos dados
            </motion.button>
          )}
          <SairDaConta />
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
        {onImportar && (
          <button type="button" className="btn btn-ghost" onClick={onImportar}>
            <FileUp size={18} /> Importar MAP (PDF)
          </button>
        )}
      </section>
    )
  }
  const linhas = [
    ['Estabelecimento', map.estabelecimento],
    ['Tipo', map.tipoEstabelecimento],
    ['Morada', map.morada],
    ['Horário', map.horario],
    ['Edifícios', map.edificios?.map((e) => (e.pisos ? `${e.nome} (${e.pisos} pisos)` : e.nome)).join('; ')],
    ['Pisos', map.manual ? map.andares?.join(', ') : ''],
    ['Sistemas', map.sistemas?.length ? `${map.sistemas.length} grupos importados para o cadastro` : ''],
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
        {map.arquivo ? `De ${map.arquivo}, importado` : 'Inserido à mão'} em {new Date(map.importadoEm).toLocaleDateString('pt-BR')}.
      </p>
      {onImportar && (
        <button type="button" className="link-btn link-left" onClick={onImportar}>
          <FileUp size={14} /> {map.arquivo ? 'Importar outro MAP' : 'Importar o MAP (PDF)'}
        </button>
      )}
    </section>
  )
}

/* Referência: os atos em cadeia que o app propõe e a base legal de cada um */
function RegrasAtos() {
  const gatilho = (g) => (g === 'relato' ? 'ao registrar' : g === 'quiz' ? 'no próprio registro' : `ao concluir a etapa de ${g.slice(6)}`)
  return (
    <section className="panel">
      <h3 className="section-title">Atos em cadeia</h3>
      <p className="panel-muted">Quando um registro obriga a outro ato, o app propõe o próximo já preenchido. A base é o regime jurídico de SCIE (DL 220/2008).</p>
      <ul className="cadeia-lista">
        {REGRAS.map((r) => (
          <li key={r.id} className="cadeia-item regra">
            <span className="regra-de">
              {r.de.map((rs) => (
                <span key={rs} className="rs-badge rs-badge-mini">
                  {rotuloRS(rs)}
                </span>
              ))}
            </span>
            <span>
              <strong>{r.nome}</strong>
              <span>
                {gatilho(r.gatilho)}: {r.para.map((x) => (x === 'prazo' ? 'agenda um prazo' : `${rotuloRS(x)} (${nomeRS(x).toLowerCase()})`)).join(' ou ')}
              </span>
              <small>{r.base}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* Todas as pessoas com o cargo de cada uma; o responsável de segurança muda os cargos aqui */
function PessoasECargos({ onAbrir }) {
  const m = useCargos()
  const toast = useToast()
  const { pode } = usePermissoes()
  const editar = pode('cargos')
  return (
    <section className="panel">
      <h3 className="section-title">Pessoas e cargos</h3>
      <p className="panel-muted">O cargo define o que cada pessoa pode fazer no app.{editar ? ' Como responsável de segurança, você pode mudar os cargos.' : ''}</p>
      <ul className="cargos-lista">
        {perfis.map((p) => {
          const c = cargoDe(p.nome, m)
          return (
            <li key={p.nome} className="cargo-linha">
              <button type="button" className="person-btn cargo-pessoa" onClick={() => onAbrir(p.nome)}>
                <span className="avatar" aria-hidden>
                  {iniciais(p.nome)}
                </span>
                <span>
                  <span className="panel-strong">{p.nome}</span>
                  <span className="panel-muted">{p.papel}</span>
                </span>
                <span className={c.id === 'consultor' ? 'cargo-tag cargo-tag-consultor' : 'cargo-tag'} style={{ marginLeft: 'auto' }}>
                  {c.nome}
                </span>
              </button>
              {editar && (
                <select
                  className="input cargo-select"
                  aria-label={`Cargo de ${p.nome}`}
                  value={c.id}
                  onChange={(e) => {
                    if (mudarCargo(p.nome, e.target.value)) toast(`${p.nome} agora é ${CARGOS[e.target.value].nome.toLowerCase()}.`)
                    else toast('Precisa haver ao menos um responsável de segurança.', 'erro')
                  }}
                >
                  {ORDEM_CARGOS.map((id) => (
                    <option key={id} value={id}>
                      {CARGOS[id].nome}
                    </option>
                  ))}
                </select>
              )}
            </li>
          )
        })}
      </ul>
      <details className="cargos-ref">
        <summary className="field-label">O que cada cargo pode fazer</summary>
        <ul className="cargos-lista">
          {ORDEM_CARGOS.map((id) => (
            <li key={id} className="cargo-linha">
              <strong>{CARGOS[id].nome}</strong>
              <span className="panel-muted">
                {CARGOS[id].resumo}
                {CARGOS[id].base ? ` (${CARGOS[id].base})` : ''}
              </span>
              <ul className="permissoes">
                {CARGOS[id].pode.map((k) => (
                  <li key={k}>{PERMISSOES[k].toLowerCase()}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}
