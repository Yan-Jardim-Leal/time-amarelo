/* Início (dashboard), risco, pendências e alertas */
import { EQ, R, RSK, byId, day, issues, risk, lvl, loc, rel, fmtS, stTxt } from '../data.js';
import { S } from '../store.js';
import { I, Bar, Cta, Row, Bad, eqHref } from '../ui.jsx';

export function Inicio() {
  const is = issues(), n = EQ.length, bad = EQ.filter(e => lvl(e) === 'bad').length, soon = EQ.filter(e => lvl(e) === 'soon').length, ok = n - bad - soon, pend = R.filter(r => r.st !== 'Resolvido').length;
  const now = day(0), mon = [...Array(6)].map((_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); return { l: d.toLocaleDateString('pt-PT', { month: 'short' }).replace('.', ''), c: 0 } });
  let over = 0; EQ.forEach(e => { if (e.next < 0) { over++; return } const d = day(e.next), i = (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth(); if (i < 6) mon[i].c++ });
  const cols = [{ l: 'venc.', c: over, a: true }, ...mon], mx = Math.max(1, ...cols.map(c => c.c));
  const rk = risk(), next = [...EQ].filter(x => x.next >= 0).sort((a, b) => a.next - b.next)[0];
  const unsigned = R.filter(r => r.st === 'Resolvido' && !r.rub).length + S.G.filter(g => !g.signed || g.signed === 'imprimir').length;
  return (<>
    <Bar right={<a className="ib" href="#alertas" aria-label="Alertas" style={{ position: 'relative' }}><I n="bell" /><span className="dot"></span></a>} />
    <p className="m">Olá, Ana</p><h1 className="h mt8">Loja Rua Direita</h1>
    <div className="dash mt24">
      <a className="tile" href="#mapa"><p className="m">Equipamentos operacionais</p><p className="h mt8">{Math.round((n - bad) / n * 100)}%</p>
        <div className="seg mt16"><i style={{ flex: ok, background: 'var(--ink)' }}></i><i style={{ flex: soon, background: 'var(--mut)' }}></i><i style={{ flex: bad, background: 'var(--acc)' }}></i></div>
        <p className="m mt8">{ok} em dia · {soon} a vencer · <span className="acc">{bad} com problema</span></p></a>
      <div className="tile">
        <a className="kv" href="#risco"><span className="m">Risco</span><span className={'b ' + (['alto', 'crítico'].includes(rk) ? 'acc' : '')}>{rk[0].toUpperCase() + rk.slice(1)}</span></a>
        <a className="kv" href="#pendencias"><span className="m">Pendências</span><span className="b">{pend}</span></a>
        <a className="kv" href="#relatorios"><span className="m">Por assinar</span><span className="b">{unsigned}</span></a>
        <a className="kv" href="#alertas"><span className="m">Próximo prazo</span><span className="b">{next ? next.id + ', ' + rel(next.next) : '—'}</span></a>
      </div>
      <div className="tile"><p className="m">Manutenções por mês</p><div className="bars mt16">{cols.map((c, i) => (
        <div key={i} className="bc"><span className="v">{c.c || ''}</span><i style={{ '--i': i, height: Math.max(4, c.c / mx * 96) + 'px', background: c.a && c.c ? 'var(--acc)' : 'var(--ink)', opacity: c.c ? 1 : .15 }}></i><span className="m">{c.l}</span></div>))}</div></div>
      <div className="tile"><p className="m">Livros de registo</p><div className="cells mt16">{RSK.map((k, i) => {
        const rs = R.filter(r => r.rs === k), p = rs.some(r => r.st !== 'Resolvido');
        return <a key={k} className={'cell ' + (p ? 'hot' : '')} href={'#rs-' + k.toLowerCase()} style={{ '--i': i }}><span className="b">{k}</span><span>{rs.length}</span></a>;
      })}</div></div>
      <div className="tile wide2"><p className="m">Precisa de atenção</p>
        {is.slice(0, 3).map((x, i) => <Row key={i} href={eqHref(x.e.id)} main={x.t} sub={loc(x.e)} right={x.w >= 2.5 ? <Bad /> : null} />)}
        {is.length > 3 ? <a className="txt" href="#risco">Ver as {is.length}</a> : null}</div>
    </div>
    <Cta><a className="btn" href="#ler-qr"><I n="scan" />Ler QR Code</a></Cta>
  </>);
}

export function Risco() {
  const is = issues();
  return (<>
    <Bar back="inicio" /><h1 className="h">Risco {risk()}</h1>
    <p className="m mt16">Calculado com as anomalias abertas, as manutenções vencidas e o tipo de cada equipamento. Uma central ou porta corta-fogo avariada pesa mais do que um extintor fora do sítio.</p>
    <p className="lbl">O que mais pesa</p>
    {is.length ? is.map((x, i) => <Row key={i} href={eqHref(x.e.id)} main={x.t} sub={loc(x.e)} right={x.w >= 2.5 ? <Bad>crítico</Bad> : x.w >= 2 ? <span>médio</span> : <span className="m">baixo</span>} />) : <p className="m">Nada a apontar.</p>}
    {is[0] ? <Cta><a className="btn" href={'#' + eqHref(is[0].e.id)}>Resolver o mais urgente</a></Cta> : null}
  </>);
}

export function Pendencias() {
  const P = R.filter(r => r.st !== 'Resolvido');
  const cat = r => { const e = byId(r.eq[0]); if (r.rs === 'RS1') return 'Medidas pedidas em vistorias (RS1)'; if (['RS2', 'RS4'].includes(r.rs)) return 'Instalações técnicas'; return e ? { EXT: 'Extintores', CAR: 'Carretéis', SADI: 'Deteção (SADI)', PCF: 'Portas corta-fogo' }[e.t] : 'Outros' };
  const crit = r => { const e = byId(r.eq[0]); return (e && ['SADI', 'PCF'].includes(e.t)) || r.d < -14 };
  const groups = {}; P.forEach(r => (groups[cat(r)] = groups[cat(r)] || []).push(r));
  const ent = Object.entries(groups);
  return (<>
    <Bar /><h1 className="h">Pendências</h1><p className="m mt16">Tudo o que está aberto. Só fecha com a solução e o relatório da empresa.</p>
    {ent.length ? ent.map(([k, a]) => [<p key={k} className="lbl">{k}</p>, ...a.map(r => <Row key={r.id} href={'rel-' + r.id.toLowerCase()} main={r.ti} sub={`${r.id} · aberta ${rel(r.d)}${r.fwd != null ? ' · enviada à empresa' : ''}`}
      right={crit(r) ? <Bad>crítica</Bad> : r.st === 'A confirmar' ? <span className="m">a confirmar</span> : <span>média</span>} />)]) : <p className="m mt24">Sem pendências.</p>}
  </>);
}

export function Alertas() {
  const now = EQ.filter(e => lvl(e) === 'bad'), m30 = EQ.filter(e => lvl(e) === 'soon' && e.next <= 30), m60 = EQ.filter(e => lvl(e) === 'soon' && e.next > 30);
  const g = (t, es, f) => es.length ? [<p key={t} className="lbl">{t}</p>, ...es.map(e => <Row key={t + e.id} href={eqHref(e.id)} main={e.id + ' · ' + stTxt(e)} sub={loc(e)} right={<span className="m">{f(e)}</span>} />)] : null;
  return (<>
    <Bar back="inicio" /><h1 className="h">Alertas</h1><p className="m mt16">Avisamos 60, 30, 15 e 7 dias antes, no dia e depois a cada 7 dias até haver registo.</p>
    {g('Agora', now, e => e.next < 0 ? rel(e.next) : 'aberta')}{g('Próximos 30 dias', m30, e => fmtS(e.next))}{g('Até 60 dias', m60, e => fmtS(e.next))}
  </>);
}
