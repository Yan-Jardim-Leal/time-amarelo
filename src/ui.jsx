/* Peças comuns a vários ecrãs */
import qrcode from 'qrcode-generator';
import { EQ, FLOORS, lvl, stTxt, room, fval, SCH, TY } from './data.js';
import { S } from './store.js';

const P = { home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', file: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', back: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', check: 'M5 12l5 5 9-10', fire: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z', upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3', x: 'M6 6l12 12M18 6L6 18', camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', plus: 'M12 5v14M5 12h14', alert: 'M12 3l10 18H2zM12 10v4M12 17.5v.01', pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', down: 'M12 4v11M7 10l5 5 5-5M5 20h14', share: 'M12 4v11M7 9l5-5 5 5M5 14v6h14v-6', sig: 'M3 17c3-1 4-8 7-8s1 7 4 7 3-3 4-3 2 2 3 2M3 21h18', print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', grid: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16', swap: 'M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4' };

export const I = ({ n }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg>;

/* Barra do topo: voltar (link) e ações à direita */
export const Bar = ({ back, right, style }) => (
  <div className="bar" style={style}>
    {back ? <a className="ib" href={'#' + back} aria-label="Voltar"><I n="back" /></a> : <span></span>}
    {right}
  </div>
);
export const BackBtn = ({ onClick }) => (
  <div className="bar"><button className="ib" onClick={onClick} aria-label="Voltar"><I n="back" /></button><span></span></div>
);
/* Ação principal fixa em baixo */
export const Cta = ({ children, extra }) => (<><div className="spacer"></div><div className="cta">{children}{extra}</div></>);

export const Row = ({ href, main, sub, right }) => (
  <a className="row" href={'#' + href}>
    <span className="tx"><span className="b">{main}</span>{sub ? <><br /><span className="m">{sub}</span></> : null}</span>
    {right ? <span className="r">{right}</span> : null}
  </a>
);
export const Bad = ({ children }) => <span className="bad">{children}</span>;
export const St = ({ e }) => <span className={lvl(e) === 'bad' ? 'bad' : lvl(e) === 'ok' ? 'm' : ''}>{stTxt(e)}</span>;
export const eqHref = id => 'eq-' + id.toLowerCase();

/* Input de ficheiro escondido dentro de um label; devolve só os nomes, como no protótipo */
export const FileInput = ({ onFiles, ...p }) => (
  <input type="file" {...p} onChange={e => { const names = [...e.target.files].map(f => f.name); e.target.value = ''; if (names.length) onFiles(names, e) }} />
);
/* Zona de largar ficheiros */
export function Drop({ onFiles, children, className = '', style, inputProps }) {
  const on = e => { e.preventDefault(); e.currentTarget.classList.add('ov') };
  return (
    <label className={'drop ' + className} style={style}
      onDragOver={on} onDragLeave={e => e.currentTarget.classList.remove('ov')}
      onDrop={e => { e.preventDefault(); e.currentTarget.classList.remove('ov'); const n = [...e.dataTransfer.files].map(f => f.name); if (n.length) onFiles(n) }}>
      {children}<FileInput onFiles={onFiles} {...inputProps} />
    </label>
  );
}
/* Tirar foto ou escolher ficheiros */
export const SrcOpts = ({ onFiles }) => (<>
  <label className="opt"><I n="camera" /><span className="tx">Tirar foto</span><FileInput accept="image/*" capture="environment" hidden onFiles={onFiles} /></label>
  <label className="opt"><I n="upload" /><span className="tx">Escolher ficheiros</span><FileInput multiple accept="image/*,application/pdf" hidden onFiles={onFiles} /></label>
</>);

/* Planta do piso com os equipamentos (ou as marcas do registo) */
export function PlanSvg({ f, marks, onMark }) {
  const fl = FLOORS[f], hot = new Set(EQ.filter(e => e.f === f && lvl(e) === 'bad').map(room));
  const pts = marks
    ? S.marks.filter(m => m.f === f).map((m, i) => <circle key={i} cx={m.x} cy={m.y} r="9" fill="var(--ink)" />)
    : EQ.filter(e => e.f === f).map(e => {
      const l = lvl(e);
      const c = l === 'bad' ? <><circle className="ring" cx={e.x} cy={e.y} r="10" fill="var(--acc)" /><circle cx={e.x} cy={e.y} r="10" fill="var(--acc)" /></>
        : l === 'soon' ? <circle cx={e.x} cy={e.y} r="8" fill="var(--bg)" stroke="var(--ink)" strokeWidth="3" />
          : <circle cx={e.x} cy={e.y} r="8" fill="var(--mut)" />;
      return <a key={e.id} className="mk" href={'#' + eqHref(e.id)} aria-label={e.id + ', ' + stTxt(e)}><title>{e.id}</title><circle className="hit" cx={e.x} cy={e.y} r="22" />{c}</a>;
    });
  const click = marks ? ev => {
    const svg = ev.currentTarget, p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse()); onMark({ f: 0, x: Math.round(q.x), y: Math.round(q.y) });
  } : undefined;
  return (
    <svg viewBox="0 0 520 300" style={marks ? { cursor: 'crosshair' } : undefined} onClick={click} role="img" aria-label={'Planta do ' + fl.n}>
      <Rooms fl={fl} hot={marks ? null : hot} />{pts}
    </svg>
  );
}
export const Rooms = ({ fl, hot }) => fl.rooms.map(([x, y, w, h, l]) => (
  <g key={l}><rect className={'room ' + (hot && hot.has(l) ? 'hot' : '')} x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx="10" /><text className="rl" x={x + 20} y={y + 36}>{l}</text></g>
));

/* QR Code em SVG (com reserva determinística se a biblioteca falhar) */
const QC = new Map();
function qrPath(text) {
  if (QC.has(text)) return QC.get(text);
  let n, dark;
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); n = q.getModuleCount(); dark = (r, c) => q.isDark(r, c) }
  catch {
    n = 25; let s = [...text].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0 || 1; const g = []; for (let i = 0; i < n * n; i++) { s = s * 16807 % 2147483647; g.push(s % 2) }
    const fp = (r, c, a, b) => { const y = r - a, x = c - b; return y >= 0 && y < 7 && x >= 0 && x < 7 ? (y === 0 || y === 6 || x === 0 || x === 6 || (y > 1 && y < 5 && x > 1 && x < 5)) : null };
    dark = (r, c) => { for (const [a, b] of [[0, 0], [0, n - 7], [n - 7, 0]]) { const v = fp(r, c, a, b); if (v !== null) return v } return g[r * n + c] === 1 };
  }
  let p = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (dark(r, c)) p += `M${c} ${r}h1v1h-1z`;
  const out = { n, p }; QC.set(text, out); return out;
}
export function QR({ text }) {
  const { n, p } = qrPath(text);
  return <svg viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label={'QR Code ' + text}><path d={p} fill="#121212" /></svg>;
}

/* Campos de um registo (ficha e relatórios gerados) */
export function Fields({ r, compact }) {
  return SCH[r.rs].map((fd, i) => {
    const [, l, t] = fd;
    if (t === 'group') return compact ? <p key={i} className="m b mt16">{l}</p> : <p key={i} className="lbl" style={{ marginTop: 32 }}>{l}</p>;
    const v = fval(r, fd);
    if (t === 'rub') return <div key={i} className="kv"><span className="m">{l}</span><span className={v ? '' : 'bad'}>{v || 'Por rubricar'}</span></div>;
    if (!v) return null;
    return t === 'long'
      ? <div key={i} style={{ padding: '8px 0' }}><p className="m">{l}</p><p>{v}</p></div>
      : <div key={i} className="kv"><span className="m">{l}</span><span>{v}</span></div>;
  });
}

export const NotFound = ({ back = 'relatorios' }) => (<><Bar back={back} /><h1 className="h">Não encontrado</h1></>);

/* Escolher o tipo de equipamento */
export const TypeChips = ({ on, onPick, type, className = '' }) => (
  <div className={'chips ' + className}>{Object.entries(TY).map(([k, t]) => <button key={k} type={type} className={'chip ' + (on === k ? 'on' : '')} onClick={() => onPick(k)}>{t.n}</button>)}</div>
);

