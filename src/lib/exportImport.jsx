/* Exportar e importar relatórios: Excel (SheetJS) e PDF (jsPDF + AutoTable).
   As bibliotecas são carregadas só quando são precisas (import dinâmico). */
import { useState } from 'react';
import { R, FX, SCH, RSK, RSF, RSN, TIK, ENT, T0, getF, fval, fmt, ddmm, isoD, noon, nextId } from '../data.js';
import { S, render, toast, openSheet, closeSheet } from '../store.js';
import { I } from '../ui.jsx';
import { isIOS } from './notify.js';

/* Âmbito: 'all', 'rs:RS5' ou 'doc:D-2026-04' */
export function scopeOf(v) {
  if (v.startsWith('doc:')) {
    const g = S.G.find(x => x.id === v.slice(4));
    if (g) { const from = g.base - g.per, recs = R.filter(r => r.d <= g.base && r.d > from), keys = g.k === 'dossie' ? RSK : g.k === 'livro' ? [g.rs] : RSK.filter(k => recs.some(r => r.rs === k)); return { ti: g.ti + (g.rs ? ' ' + g.rs : ''), file: `${g.id}-${g.k === 'livro' ? 'Livro-' + g.rs : g.k === 'dossie' ? 'Dossie' : 'Relatorio-anual'}`, keys, recs, from: from + 1, to: g.base, g } }
  }
  if (v.startsWith('rs:')) { const k = v.slice(3), recs = R.filter(r => r.rs === k); return { ti: `Livro de registo ${k} · ${RSF[k]}`, file: `Livro-${k}`, keys: [k], recs, from: Math.min(0, ...recs.map(r => r.d)), to: 0, rs: k } }
  return { ti: 'Registos de segurança RS1 a RS10', file: 'Registos-RS1-RS10', keys: RSK, recs: [...R], from: Math.min(0, ...R.map(r => r.d)), to: 0 };
}
const xcols = k => [['_id', 'N.º do registo'], ['_st', 'Estado'], ...SCH[k].filter(f => f[2] !== 'group')];
function xcell(r, [k, , t]) {
  const f = getF(r), v = f[k];
  if (k === '_id') return r.id; if (k === '_st') return r.st;
  if (t === 'date') return noon(r.d);
  if (t === 'dt') return v ? `${ddmm(r.d)} ${v}` : '';
  if (t === 'eur' || t === 'num') return v === '' || v == null || isNaN(+v) ? '' : +v;
  if (t === 'rub') return r.rub ? `Rubricado por ${r.rub}` : '';
  if (t === 'file') return r.files.join(', ');
  return v == null ? '' : String(v);
}

let DLP = null;
async function saveBlob(blob, name) {
  if (window.claude && typeof window.claude.use === 'function') {
    const dl = await (DLP || (DLP = window.claude.use('downloads')));
    if (dl) { try { await dl.save({ filename: name, data: blob }); return } catch (err) { if (err && err.code === 'declined') throw Object.assign(new Error('declined'), { quiet: true }); throw err } }
  }
  const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
  if (isIOS && file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return } catch (err) { if (err && err.name === 'AbortError') return } }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}

const loadXLSX = () => import('xlsx');

async function toXlsx(sc) {
  const X = await loadXLSX(), wb = X.utils.book_new();
  const info = [['Registos de Segurança · Medidas de Autoproteção (art. 201.º do RT-SCIE)'], [], ...ENT, ['Documento', sc.ti], ['Período', sc.recs.length ? `${ddmm(sc.from)} a ${ddmm(sc.to)}` : ''], ['Exportado em', ddmm(0)], [], ['Livro', 'Nome', 'Registos'], ...sc.keys.map(k => [k, RSF[k], sc.recs.filter(r => r.rs === k).length])];
  const w0 = X.utils.aoa_to_sheet(info); w0['!cols'] = [{ wch: 30 }, { wch: 52 }, { wch: 10 }]; X.utils.book_append_sheet(wb, w0, 'Resumo');
  sc.keys.forEach(k => {
    const C = xcols(k), rows = sc.recs.filter(r => r.rs === k).map(r => C.map(fd => xcell(r, fd)));
    const ws = X.utils.aoa_to_sheet([C.map(c => c[1]), ...rows], { cellDates: true, dateNF: 'dd/mm/yyyy' });
    ws['!cols'] = C.map(c => ({ wch: c[2] === 'long' ? 46 : c[0] === '_id' ? 16 : c[2] === 'date' ? 12 : 20 }));
    C.forEach((c, j) => { if (c[2] === 'eur') rows.forEach((_, i) => { const cell = ws[X.utils.encode_cell({ c: j, r: i + 1 })]; if (cell && cell.t === 'n') cell.z = '#,##0.00 "€"' }) });
    ws['!autofilter'] = { ref: X.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: C.length - 1, r: Math.max(rows.length, 1) } }) };
    X.utils.book_append_sheet(wb, ws, k);
  });
  return new Blob([X.write(wb, { bookType: 'xlsx', type: 'array', cellDates: true })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const b64 = t => { const b = new TextEncoder().encode(t); let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(o) };
const ub64 = t => new TextDecoder().decode(Uint8Array.from(atob(t), c => c.charCodeAt(0)));
// eslint-disable-next-line no-control-regex
const pdfTxt = t => String(t ?? '').replace(/₂/g, '2').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff€’‘“”…–—•]/g, '');

async function toPdf(sc) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' }), AT = autoTable;
  const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight(), M = { l: 57, r: 57, t: 71, b: 71 }, W = PW - M.l - M.r, LH = 18; let y = M.t;
  const font = (b, sz) => { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(sz || 12); doc.setTextColor(0) };
  const room = h => { if (y + h > PH - M.b) { doc.addPage(); y = M.t } };
  /* Parágrafo justificado com avanço na primeira linha */
  const para = (t, ind = 36) => {
    font(false); const words = pdfTxt(t).split(/\s+/).filter(Boolean), sp = doc.getTextWidth(' '); const lines = []; let cur = [], wd = 0, max = W - ind;
    words.forEach(w => { const ww = doc.getTextWidth(w); if (cur.length && wd + sp + ww > max) { lines.push(cur); cur = []; wd = 0; max = W } wd += (cur.length ? sp : 0) + ww; cur.push(w) }); if (cur.length) lines.push(cur);
    lines.forEach((ln, i) => {
      room(LH); const x0 = M.l + (i === 0 ? ind : 0), avail = W - (i === 0 ? ind : 0);
      if (i === lines.length - 1 || ln.length < 2) doc.text(ln.join(' '), x0, y);
      else { const tw = ln.reduce((a, w) => a + doc.getTextWidth(w), 0), gap = (avail - tw) / (ln.length - 1); let x = x0; ln.forEach(w => { doc.text(w, x, y); x += doc.getTextWidth(w) + gap }) }
      y += LH;
    }); y += 6;
  };
  const head = t => { room(LH * 3); y += 12; font(true); doc.text(pdfTxt(t), M.l, y); y += LH };
  const tbl = (body, opt = {}) => { AT(doc, Object.assign({ startY: y, margin: { left: M.l, right: M.r, top: M.t, bottom: M.b }, theme: 'grid', body, styles: { font: 'helvetica', fontSize: 12, textColor: 0, lineColor: 0, lineWidth: .6, cellPadding: { top: 4, bottom: 4, left: 6, right: 6 }, valign: 'top', overflow: 'linebreak' }, headStyles: { fillColor: [238, 238, 238], textColor: 0, fontStyle: 'bold', lineColor: 0, lineWidth: .6 }, columnStyles: { 0: { cellWidth: W * .38 } } }, opt)); y = doc.lastAutoTable.finalY + 12 };
  font(true); doc.text('REGISTOS DE SEGURANÇA', PW / 2, y, { align: 'center' }); y += LH; font(false); doc.text(pdfTxt('Medidas de Autoproteção · Artigo 201.º do RT-SCIE'), PW / 2, y, { align: 'center' }); y += LH * 1.6;
  tbl([...ENT, ['Documento', sc.ti + (sc.g ? ', n.º ' + sc.g.id : '')], ['Período', sc.recs.length ? `${ddmm(sc.from)} a ${ddmm(sc.to)}` : '—']].map(r => r.map(pdfTxt)));
  head('1. Objeto'); para('O presente documento compila os registos de segurança do edifício identificado, relativos ao período indicado, nos termos do artigo 201.º da Portaria n.º 1532/2008, de 29 de dezembro, na redação em vigor. Os registos e os documentos originais são conservados durante, pelo menos, 10 anos.');
  sc.keys.forEach((k, i) => {
    head(`${i + 2}. ${k} · ${RSF[k]}`); const a = sc.recs.filter(r => r.rs === k);
    if (!a.length) { para('Sem registos no período.'); return }
    a.forEach(r => { room(110); tbl(SCH[k].filter(f => f[2] !== 'group').map(fd => [fd[1], fd[2] === 'rub' ? (r.rub ? 'Rubricado por ' + r.rub : '') : fval(r, fd)].map(pdfTxt)), { head: [[pdfTxt(`${r.id} · ${r.st}`), '']], headStyles: { fillColor: [238, 238, 238], textColor: 0, fontStyle: 'bold', lineColor: 0, lineWidth: .6 }, showHead: 'everyPage', rowPageBreak: 'avoid', didParseCell: d => { if (d.section === 'head' && d.column.index === 0) d.cell.colSpan = 2 } }) });
  });
  head(`${sc.keys.length + 2}. Assinaturas`); para('Declaro que os registos acima correspondem às ocorrências e intervenções verificadas no período.');
  room(150); y += 12; font(false); doc.text(pdfTxt(`Bragança, ${fmt(sc.to)}`), PW - M.r, y, { align: 'right' }); y += 60;
  const cw = (W - 43) / 2; [['O Responsável de Segurança', '(Ana Costa)'], ['O Delegado de Segurança', '(Rui Santos)']].forEach(([a, b], i) => { const x = M.l + i * (cw + 43); doc.setLineWidth(.6); doc.line(x, y, x + cw, y); doc.text(pdfTxt(a), x + cw / 2, y + LH, { align: 'center' }); doc.text(b, x + cw / 2, y + LH * 2, { align: 'center' }) }); y += LH * 3;
  if (sc.g && sc.g.signed === 'digital') { y += 12; room(LH); font(false, 10); doc.text(pdfTxt(`Assinado digitalmente por Ana Costa, responsável de segurança, a ${fmt(sc.g.base)} · código ${sc.g.id.replace(/\D/g, '').slice(-4)}-7F3A`), M.l, y) }
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); font(false, 10); doc.setTextColor(90); doc.text(pdfTxt(`${sc.file} · Página ${i} de ${n}`), PW / 2, PH - 36, { align: 'center' }) }
  /* Dados embutidos no PDF para o poder importar de volta */
  const data = { v: 1, app: 'registos-scie', recs: sc.recs.map(r => { const F = {}; SCH[r.rs].forEach(([k, , t]) => { const v = getF(r)[k]; if (!['group', 'rub', 'file', 'date'].includes(t) && v != null && v !== '') F[k] = v }); return { id: r.id, rs: r.rs, st: r.st, date: isoD(r.d), F, files: r.files, rub: r.rub || '' } }) };
  doc.setProperties({ title: pdfTxt(sc.ti), subject: 'Registos de Segurança SCIE', author: 'Ana Costa', creator: 'Registos SCIE', keywords: 'MDLDATA:' + b64(JSON.stringify(data)) });
  return doc.output('blob');
}

const norm = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const pDate = v => {
  if (v instanceof Date && !isNaN(v)) { const d = new Date(v.getTime() + 6 * 36e5); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - T0) / 864e5) }
  if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return Math.round((new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - T0) / 864e5) }
  const m = String(v ?? '').match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); if (m) return Math.round((new Date(+m[3], m[2] - 1, +m[1]) - T0) / 864e5);
  const i = String(v ?? '').match(/(\d{4})-(\d{2})-(\d{2})/); if (i) return Math.round((new Date(+i[1], i[2] - 1, +i[3]) - T0) / 864e5); return null;
};
function rowsFromWb(X, wb) {
  const out = [];
  wb.SheetNames.forEach(sn => {
    const k = sn.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!SCH[k]) return; const C = xcols(k), aoa = X.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }); if (!aoa.length) return;
    const hdr = aoa[0].map(norm), idx = C.map(c => hdr.indexOf(norm(c[1])));
    aoa.slice(1).forEach(row => {
      if (row.every(v => v === '' || v == null)) return; const o = { rs: k, F: {}, files: [] };
      C.forEach(([kk, , t], j) => {
        const i = idx[j]; if (i < 0) return; const v = row[i]; if (v === '' || v == null) return;
        if (kk === '_id') o.id = String(v).trim(); else if (kk === '_st') o.st = String(v).trim();
        else if (t === 'date') { const d = pDate(v); if (d != null) o.d = d }
        else if (t === 'dt') { const tm = String(v instanceof Date ? v.toTimeString() : v).match(/(\d{1,2}:\d{2})/); if (tm) o.F[kk] = tm[1]; const d = pDate(v); if (d != null && o.d == null) o.d = d }
        else if (t === 'rub') { const m = String(v).match(/por\s+(.+)$/i); o.rub = m ? m[1].trim() : 'Ana Costa' }
        else if (t === 'file') o.files = String(v).split(',').map(x => x.trim()).filter(Boolean);
        else if (t === 'eur' || t === 'num') { const n = parseFloat(String(v).replace(/[€\s]/g, '').replace(',', '.')); if (!isNaN(n)) o.F[kk] = n }
        else o.F[kk] = String(v);
      });
      out.push(o);
    });
  });
  return out;
}
function addImported(list) {
  let add = 0, dup = 0; const per = {};
  list.forEach(o => {
    const k = o.rs; if (!SCH[k]) return; if (o.id && R.some(r => r.id === o.id)) { dup++; return }
    const id = o.id && new RegExp('^' + k + '-\\d{4}-\\d{1,4}$').test(o.id) ? o.id : nextId(k), F = {};
    SCH[k].forEach(([kk, , t]) => { const v = o.F && Object.prototype.hasOwnProperty.call(o.F, kk) ? o.F[kk] : null; if (v != null && v !== '' && !['group', 'rub', 'file', 'date'].includes(t)) F[kk] = typeof v === 'number' ? v : String(v).slice(0, 2000) });
    const ti = String(F[TIK[k]] || RSF[k]), st = ['Pendente', 'Resolvido', 'A confirmar'].includes(o.st) ? o.st : 'Resolvido';
    FX[id] = F; R.push({ id, rs: k, ti: ti.length > 60 ? ti.slice(0, 57) + '…' : ti, eq: [], d: Number.isFinite(o.d) ? o.d : 0, st, by: '', files: (o.files || []).map(String).slice(0, 20), rub: o.rub ? String(o.rub).slice(0, 80) : '' }); add++; per[k] = (per[k] || 0) + 1;
  });
  R.sort((a, b) => b.d - a.d); return { add, dup, per };
}
async function importFile(f) {
  if (!f) return; const name = f.name || 'ficheiro', low = name.toLowerCase();
  try {
    if (low.endsWith('.pdf') || f.type === 'application/pdf') {
      if (f.size > 25e6) throw new Error('big'); const buf = new Uint8Array(await f.arrayBuffer()); let t = ''; for (let i = 0; i < buf.length; i += 8192) t += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
      const m = t.match(/MDLDATA:([A-Za-z0-9+/=]+)/);
      if (!m) { S.archive.unshift({ n: name, d: 0 }); impDone({ add: 0, dup: 0, per: {}, other: name }); return }
      const data = JSON.parse(ub64(m[1])); impDone(addImported((data.recs || []).map(o => ({ rs: String(o.rs), id: String(o.id || ''), st: o.st, F: o.F || {}, files: o.files || [], rub: o.rub || '', d: pDate(o.date) }))), name);
    } else {
      const X = await loadXLSX(); const wb = X.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); const list = rowsFromWb(X, wb);
      if (!list.length) { closeSheet(); toast('Não encontrei separadores RS1 a RS10 neste ficheiro. Use o modelo Excel.'); return }
      impDone(addImported(list), name);
    }
  } catch (err) { console.error(err); closeSheet(); toast('Não foi possível ler este ficheiro.') }
}
function impDone(res, name) {
  render();
  if (res.other) {
    openSheet(<><div className="done"><I n="check" /></div><p className="h">Guardado em Por organizar</p><p className="m mt16">{res.other} não foi criado pela app, por isso ainda não consigo ler as tabelas. Fica em Relatórios, em Por organizar, e a IA vai criar os registos numa próxima versão.</p><div className="mt24"><button className="btn" onClick={() => closeSheet()}>Fechar</button></div></>);
    return;
  }
  const rows = Object.entries(res.per).sort((a, b) => RSK.indexOf(a[0]) - RSK.indexOf(b[0])).map(([k, n]) => <a key={k} className="row" href={'#rs-' + k.toLowerCase()}><span className="tx"><span className="b">{k} · {RSN[k]}</span><br /><span className="m">{n} registo{n > 1 ? 's' : ''} novo{n > 1 ? 's' : ''}</span></span><span className="r"><I n="right" /></span></a>);
  openSheet(<><div className="done"><I n="check" /></div><p className="h">{res.add ? `${res.add} registo${res.add > 1 ? 's' : ''} importado${res.add > 1 ? 's' : ''}` : 'Nada de novo'}</p><p className="m mt16">{name || ''}{res.dup ? ` · ${res.dup} já existia${res.dup > 1 ? 'm' : ''} e não ${res.dup > 1 ? 'foram duplicados' : 'foi duplicado'}` : ''}</p><div className="mt24">{rows}</div><div className="mt24"><button className="btn" onClick={() => closeSheet()}>Fechar</button></div></>);
}

/* Botão de exportação com indicador de progresso no lugar do ícone */
function XBtn({ icon, title, sub, run }) {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (busy) return; setBusy(true);
    try { const msg = await run(); closeSheet(); toast(msg) }
    catch (err) { if (err && err.quiet) { closeSheet(); toast('Transferência cancelada.'); return } console.error(err); setBusy(false); toast('Não foi possível criar o ficheiro. Tente outra vez.') }
  };
  return <button className={'opt' + (busy ? ' busy' : '')} onClick={click}>{busy ? <span className="spin"></span> : <I n={icon} />}<span className="tx"><span className="b">{title}</span><br /><span className="m">{sub}</span></span></button>;
}
function ImpBtn() {
  const [busy, setBusy] = useState(false);
  return (
    <label className={'opt' + (busy ? ' busy' : '')}>{busy ? <span className="spin"></span> : <I n="upload" />}<span className="tx"><span className="b">Importar Excel ou PDF</span><br /><span className="m">Ficheiros exportados pela app ou o modelo preenchido</span></span>
      <input type="file" hidden accept=".xlsx,.xls,.csv,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) { setBusy(true); importFile(f) } }} /></label>
  );
}
function TplBtn() {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (busy) return; setBusy(true);
    try { await saveBlob(await toXlsx({ ti: 'Modelo para importar', file: 'Modelo-Registos-SCIE', keys: RSK, recs: [], from: 0, to: 0 }), 'Modelo-Registos-SCIE.xlsx'); closeSheet(); toast('Modelo pronto. Preencha uma linha por registo e importe.') }
    catch (err) { if (err && err.quiet) { closeSheet(); toast('Transferência cancelada.'); return } console.error(err); setBusy(false); toast('Não foi possível criar o ficheiro. Tente outra vez.') }
  };
  return <button className={'txt' + (busy ? ' busy' : '')} onClick={click}>Descarregar modelo Excel vazio</button>;
}

function XSheet({ v }) {
  const sc = scopeOf(v), n = sc.recs.length;
  return (<>
    <p className="h">Exportar e importar</p><p className="m mt8">{sc.ti} · {n} registo{n !== 1 ? 's' : ''}</p>
    <div className="mt24">
      <XBtn icon="file" title="Exportar PDF" sub="Documento A4 em Arial 12, com tabelas e assinaturas" run={async () => { const s = scopeOf(v); await saveBlob(await toPdf(s), s.file + '.pdf'); return `PDF pronto: ${s.file}.pdf` }} />
      <XBtn icon="grid" title="Exportar Excel" sub="Um separador por livro, com filtros" run={async () => { const s = scopeOf(v); await saveBlob(await toXlsx(s), s.file + '.xlsx'); return `Excel pronto: ${s.file}.xlsx` }} />
      <ImpBtn />
    </div>
    <div className="mt8"><TplBtn /></div>
  </>);
}

export const openXSheet = v => openSheet(<XSheet v={v || 'all'} />);
