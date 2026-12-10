/* Mapa, edição do mapa, equipamentos e etiquetas QR */
import { useRef, useState } from 'react';
import { EQ, R, FLOORS, TY, RSN, byId, lvl, loc, fmt, day, url } from '../data.js';
import { S, render, go, toast } from '../store.js';
import { I, Bar, Cta, Row, Bad, St, PlanSvg, Rooms, QR, FileInput, NotFound, TypeChips, eqHref } from '../ui.jsx';

const FloorChips = () => (
  <div className="chips mt24">{FLOORS.map((f, i) => <button key={i} className={'chip ' + (S.floor === i ? 'on' : '')} onClick={() => { S.floor = i; render() }}>{f.n}</button>)}</div>
);

export function Mapa() {
  return (<>
    <Bar right={<span style={{ display: 'flex' }}><a className="ib" href="#editar-mapa" aria-label="Editar mapa"><I n="pen" /></a><a className="ib" href="#lista" aria-label="Ver lista"><I n="list" /></a></span>} />
    <h1 className="h">Mapa</h1>
    <FloorChips />
    <div className="plan mt24"><PlanSvg f={S.floor} /></div>
    <p className="m mt16">Toque num equipamento para ver o histórico. A vermelho, o que precisa de atenção.</p>
  </>);
}

/* Remover pede dois toques */
function eqdel(v) {
  if (S.delArm !== v) { S.delArm = v; render(); if (location.hash === '#editar-mapa') toast('Toque outra vez para remover.'); return }
  EQ.splice(EQ.findIndex(e => e.id === v), 1); S.ed.sel = null; S.delArm = null;
  if (location.hash === '#editar-mapa') render(); else go('mapa');
  toast(`${v} removido.`);
}

const svgPt = (svg, ev) => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return { x: Math.max(12, Math.min(508, Math.round(q.x))), y: Math.max(12, Math.min(288, Math.round(q.y))) } };

export function EditMap() {
  const ed = S.ed, f = S.floor, sel = ed.sel && byId(ed.sel), fl = FLOORS[f];
  const drag = useRef(null), [dp, setDp] = useState(null);
  const down = ev => {
    const svg = ev.currentTarget, g = ev.target.closest('[data-mk]'), pt = svgPt(svg, ev);
    if (g) { drag.current = { id: g.dataset.mk, x0: pt.x, y0: pt.y, moved: false }; svg.setPointerCapture?.(ev.pointerId); ev.preventDefault(); return }
    const t = ed.t, n = Math.max(0, ...EQ.filter(e => e.t === t).map(e => +e.id.split('-')[1])) + 1, id = `${t}-${String(n).padStart(2, '0')}`;
    EQ.push({ id, t, d: 'Novo ' + TY[t].n.toLowerCase(), f, x: pt.x, y: pt.y, last: 0, next: TY[t].per }); ed.sel = id; render(); toast(`${id} adicionado, com QR pronto a imprimir.`);
  };
  const move = ev => {
    const d = drag.current; if (!d) return; const pt = svgPt(ev.currentTarget, ev);
    if (Math.abs(pt.x - d.x0) + Math.abs(pt.y - d.y0) > 4) d.moved = true;
    if (d.moved) { d.pt = pt; setDp({ id: d.id, ...pt }) }
  };
  const up = () => {
    const d = drag.current; if (!d) return; drag.current = null; const e = byId(d.id);
    if (d.moved && d.pt) { e.x = d.pt.x; e.y = d.pt.y } ed.sel = d.id; setDp(null); render();
  };
  return (<>
    <Bar back="mapa" /><h1 className="h">Editar mapa</h1><p className="m mt16">Toque num espaço vazio para adicionar. Arraste para mover.</p>
    <FloorChips />
    <p className="lbl" style={{ marginTop: 24 }}>Adicionar</p>
    <TypeChips on={ed.t} onPick={k => { ed.t = k; render() }} />
    <div className="plan mt24">
      <svg viewBox="0 0 520 300" style={{ touchAction: 'none', cursor: 'crosshair' }} role="img" aria-label="Planta editável" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <Rooms fl={fl} />
        {EQ.filter(e => e.f === f).map(e => {
          const p = dp && dp.id === e.id ? dp : e, on = ed.sel === e.id;
          return <g key={e.id} className="mk" data-mk={e.id}><circle className="hit" cx={p.x} cy={p.y} r="22" /><circle cx={p.x} cy={p.y} r={on ? 12 : 9} fill={on ? 'var(--acc)' : 'var(--ink)'} /></g>;
        })}
      </svg>
    </div>
    {sel ? <div className="row mt16"><span className="tx"><span className="b">{sel.id}</span><br /><span className="m">{TY[sel.t].n} · {loc(sel)}</span></span><a className="txt" href={'#editar-' + sel.id.toLowerCase()}>Editar</a></div> : null}
    <Cta extra={sel
      ? <button className="txt" onClick={() => eqdel(sel.id)}>Remover {sel.id}</button>
      : <label className="txt">Substituir planta<FileInput accept="image/*,application/pdf" hidden onFiles={n => toast(`Planta ${n[0]} carregada.`)} /></label>}>
      <a className="btn" href="#mapa">Concluir</a>
    </Cta>
  </>);
}

export function EqEdit({ id }) {
  const e = byId(id), [t, setT] = useState(e && e.t), ed = useRef(), el = useRef();
  if (!e) return <NotFound back="mapa" />;
  const last = day(e.last), iso = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
  const save = ev => {
    ev.preventDefault(); e.t = t; e.d = ed.current.value.trim() || e.d;
    const v = el.current.value; if (v) e.last = Math.round((new Date(v + 'T00:00') - day(0)) / 864e5);
    e.next = e.last + TY[e.t].per; go(eqHref(e.id)); toast('Equipamento atualizado.');
  };
  return (<>
    <Bar back={eqHref(e.id)} /><p className="m">{e.id}</p><h1 className="h mt8">Editar equipamento</h1>
    <form onSubmit={save} style={{ display: 'contents' }}>
      <p className="lbl" style={{ marginTop: 24 }}>Tipo</p><TypeChips type="button" on={t} onPick={setT} />
      <p className="lbl" style={{ marginTop: 24 }}>Descrição</p><input ref={ed} id="ed" defaultValue={e.d} required />
      <p className="lbl" style={{ marginTop: 24 }}>Última manutenção</p><input ref={el} id="el" type="date" defaultValue={iso} required />
      <p className="m mt8">A próxima é calculada pela periodicidade do tipo.</p>
      <Cta extra={<button type="button" className="txt" onClick={() => eqdel(e.id)}>{S.delArm === e.id ? 'Toque outra vez para remover' : 'Remover equipamento'}</button>}><button className="btn">Guardar</button></Cta>
    </form>
  </>);
}

export function Lista() {
  const q = (S.q || '').toLowerCase(), es = EQ.filter(e => !q || (e.id + e.d + loc(e)).toLowerCase().includes(q));
  return (<>
    <Bar back="mapa" /><h1 className="h">Equipamentos</h1>
    <input className="mt24" placeholder="Procurar" value={S.q || ''} onChange={e => { S.q = e.target.value; render() }} aria-label="Procurar" />
    <div className="mt16" id="lr">{es.length ? es.map(e => <Row key={e.id} href={eqHref(e.id)} main={e.id} sub={e.d + ' · ' + loc(e)} right={lvl(e) === 'bad' ? <Bad /> : null} />) : <p className="m mt16">Nada encontrado.</p>}</div>
    <Cta><a className="btn" href="#etiquetas">Imprimir etiquetas QR</a></Cta>
  </>);
}

export function Equip({ id, onFlow }) {
  const e = byId(id); if (!e) return <NotFound back="mapa" />;
  const h = R.filter(r => r.eq.includes(e.id)), pend = h.filter(r => r.st !== 'Resolvido'), past = h.filter(r => r.st === 'Resolvido');
  const c = ['SADI', 'PCF'].includes(e.t) ? ['AlarmTec, Lda', 'ANEPC 0458'] : ['ExtinNorte, Lda', 'ANEPC 1127'];
  return (<>
    <Bar back="mapa" right={<span style={{ display: 'flex' }}><a className="ib" href={'#editar-' + e.id.toLowerCase()} aria-label="Editar"><I n="pen" /></a><button className="ib" onClick={() => { S.sel = new Set([e.id]); go('etiquetas') }} aria-label="Imprimir etiqueta"><I n="print" /></button></span>} />
    <div className="qrbox"><QR text={url(e.id)} /></div><h1 className="h mt24">{e.id}</h1><p className="m mt8">{TY[e.t].n}, {e.d} · {loc(e)}</p><p className="mt16"><St e={e} /></p>
    <p className="lbl">Selo de manutenção</p>
    <div className="kv"><span className="m">Empresa</span><span>{c[0]}</span></div><div className="kv"><span className="m">Registo / alvará</span><span>{c[1]}</span></div>
    <div className="kv"><span className="m">Última manutenção</span><span>{fmt(e.last)}</span></div><div className="kv"><span className="m">Próxima até</span><span className={e.next < 0 ? 'bad' : ''}>{fmt(e.next)}</span></div>
    {pend.length ? <><p className="lbl">Pendente</p>{pend.map(r => <Row key={r.id} href={'rel-' + r.id.toLowerCase()} main={r.ti} sub={r.id} />)}</> : null}
    <p className="lbl">Histórico</p>{past.length ? past.map(r => <Row key={r.id} href={'rel-' + r.id.toLowerCase()} main={r.ti} sub={`${RSN[r.rs]} · ${fmt(r.d)}`} />) : <p className="m">Ainda sem registos.</p>}
    <Cta><button className="btn" onClick={() => onFlow(e.id)}>Registar manutenção ou anomalia</button></Cta>
  </>);
}

export function Etiquetas() {
  S.sel = S.sel || new Set(EQ.map(e => e.id));
  return (<>
    <Bar back="lista" /><h1 className="h">Etiquetas</h1><p className="m mt16">Cole cada uma no equipamento. A câmara do telemóvel abre a ficha, sem instalar nada.</p>
    <div className="mt24">{EQ.map(e => <label key={e.id} className="row"><input type="checkbox" checked={S.sel.has(e.id)} onChange={ev => { if (ev.target.checked) S.sel.add(e.id); else S.sel.delete(e.id); render() }} /><span className="tx"><span className="b">{e.id}</span><br /><span className="m">{loc(e)}</span></span></label>)}</div>
    <div className="labels mt24">{EQ.filter(e => S.sel.has(e.id)).map(e => <figure key={e.id}><QR text={url(e.id)} /><span style={{ fontWeight: 600 }}>{e.id}</span></figure>)}</div>
    <Cta><button className="btn" onClick={() => toast('Na app final abre a impressão das etiquetas.')} disabled={!S.sel.size}>Imprimir {S.sel.size} etiqueta{S.sel.size === 1 ? '' : 's'}</button></Cta>
  </>);
}

