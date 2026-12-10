/* Relatórios: livros RS1 a RS10, novo registo, relatórios gerados, assinatura, impressão,
   ficha do registo, ficheiros antigos e ocorrência rápida */
import { Fragment, useRef } from 'react';
import { EQ, R, FX, SCH, RSK, RSF, RSN, RS1N, TIK, TY, GT, GP, SIGN, byId, getF, fval, loc, lvl, fmt, fmtS, rel, day, nextId, T0, docScope } from '../data.js';
import { S, render, go, toast } from '../store.js';
import { I, Bar, BackBtn, Cta, Row, Bad, Fields, FileInput, Drop, SrcOpts, NotFound } from '../ui.jsx';
import { openXSheet } from '../lib/exportImport.jsx';

const XBtnTop = ({ v, icon = 'swap', label = 'Exportar ou importar' }) => (
  <button className="ib" onClick={() => openXSheet(v)} aria-label={label} title={label}><I n={icon} /></button>
);
const relHref = id => 'rel-' + id.toLowerCase();
const plural = (n, s, p = s + 's') => n > 1 ? p : s;

export function Relatorios() {
  const book = k => {
    const rs = R.filter(r => r.rs === k), p = rs.filter(r => r.st !== 'Resolvido').length;
    return <Row key={k} href={'rs-' + k.toLowerCase()} main={`${k} · ${RSN[k]}`} sub={rs.length ? `${rs.length} registo${rs.length > 1 ? 's' : ''} · último ${rel(Math.max(...rs.map(r => r.d)))}` : RSF[k]} right={p ? <Bad>{p} pendente{p > 1 ? 's' : ''}</Bad> : null} />;
  };
  return (<>
    <Bar right={<XBtnTop v="all" />} /><h1 className="h">Relatórios</h1><p className="m mt16">Gerados a partir dos registos, para assinar digitalmente ou imprimir e rubricar.</p>
    <p className="lbl">Gerados</p>
    {S.G.map(g => <Row key={g.id} href={'doc-' + g.id.toLowerCase()} main={g.ti + (g.rs ? ' ' + g.rs : '')} sub={`${fmt(g.base)} · ${g.signed ? SIGN[g.signed] : 'por assinar'}`} right={!g.signed || g.signed === 'imprimir' ? <Bad /> : null} />)}
    <p className="lbl">Livros de registo</p>{RSK.map(book)}
    {S.archive.length ? <><p className="lbl">Por organizar</p>{S.archive.map((f, i) => <button key={i} className="row" onClick={() => toast('Pré-visualização do ficheiro.')}><span className="tx"><span className="b">{f.n}</span><br /><span className="m">A IA vai criar o registo · {fmtS(f.d)}</span></span></button>)}</> : null}
    <Cta extra={<a className="txt" href="#arquivo">Carregar ficheiros antigos</a>}><a className="btn" href="#gerar">Gerar relatório</a></Cta>
  </>);
}

export function RsBook({ k }) {
  k = k.toUpperCase(); if (!RSF[k]) return <NotFound />;
  const rs = R.filter(r => r.rs === k), pend = rs.filter(r => r.st !== 'Resolvido'), done = rs.filter(r => r.st === 'Resolvido');
  const alt = ['RS3', 'RS5'].includes(k) ? <a className="txt" href="#ler-qr">Usar o QR do equipamento</a> : k === 'RS7' ? <a className="txt" href="#ocorrencia">Registo rápido em 2 passos</a> : null;
  const list = a => a.map(r => <Row key={r.id} href={relHref(r.id)} main={r.ti} sub={`${r.id} · ${fmtS(r.d)}${r.eq.length ? ' · ' + r.eq.join(', ') : ''}`} right={r.st !== 'Resolvido' ? <Bad>{r.st}</Bad> : null} />);
  return (<>
    <Bar back="relatorios" right={<XBtnTop v={'rs:' + k} />} /><p className="m">Livro de registo {k}</p><h1 className="h mt8">{RSF[k]}</h1>
    {pend.length ? <><p className="lbl">Pendentes</p>{list(pend)}</> : null}
    {done.length ? <><p className="lbl">Registos</p>{list(done)}</> : null}
    {!rs.length ? <p className="m mt24">Sem registos. Aparecem aqui assim que registar.</p> : null}
    {k === 'RS1' ? <><p className="lbl">Tipos</p>{Object.entries(RS1N).map(([a, b]) => <div key={a} style={{ padding: '8px 0' }}><p className="b">{a}</p><p className="m">{b}</p></div>)}</> : null}
    <Cta extra={alt}><a className="btn" href={'#novo-' + k.toLowerCase()}><I n="plus" />Novo registo</a></Cta>
  </>);
}

/* Escolha única em chips (ex.: tipo do RS1) */
function Choice({ name, opts, k }) {
  const box = useRef(), note = useRef();
  const pick = (b, x) => { box.current.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); if (note.current) note.current.textContent = RS1N[x] };
  return (<>
    <div ref={box} className="chips" data-choice={name}>{opts.map((x, i) => <button key={x} type="button" className={'chip ' + (i === 1 ? 'on' : '')} onClick={e => pick(e.currentTarget, x)}>{x}</button>)}</div>
    {k === 'RS1' ? <p ref={note} className="m mt8" id="rs1n">{RS1N[opts[1]]}</p> : null}
  </>);
}

export function NovoRS({ k }) {
  k = k.toUpperCase(); const sc = SCH[k]; const fl = useRef();
  if (!sc) return <NotFound />;
  const d0 = day(0), today = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
  const fld = ([key, l, t, o], i) => {
    if (t === 'group') return <p key={i} className="lbl">{l}</p>;
    const lab = <p className="m b" style={{ margin: '24px 0 8px' }}>{l}</p>;
    let input;
    if (t === 'date') input = <input type="date" name={key} defaultValue={today} />;
    else if (t === 'dt') input = <input type="time" name={key} defaultValue={key === 'ini' ? '09:00' : '12:00'} />;
    else if (t === 'choice') input = <Choice name={key} opts={o} k={k} />;
    else if (t === 'long') input = <textarea name={key} required={key === TIK[k]}></textarea>;
    else if (t === 'file') input = <label className="opt"><I n="upload" /><span ref={fl} className="tx" id="fl">Juntar ficheiros</span><FileInput multiple hidden accept="image/*,application/pdf" onFiles={n => { S.rsFiles = n; if (fl.current) fl.current.textContent = n.join(', ') }} /></label>;
    else if (t === 'rub') return <label key={i} className="row mt24"><input type="checkbox" name="rub" defaultChecked /><span className="tx">{l} como Ana Costa</span></label>;
    else input = <input name={key} {...(t === 'eur' || t === 'num' ? { type: 'number', min: 0, inputMode: 'decimal' } : {})} placeholder={t === 'eur' ? '€' : ''} required={key === TIK[k]} />;
    return <Fragment key={i}>{lab}{input}</Fragment>;
  };
  const submit = e => {
    e.preventDefault(); const f = e.currentTarget, fd = new FormData(f), F = {};
    SCH[k].forEach(([key, , t]) => { if (t === 'choice') { F[key] = f.querySelector(`[data-choice=${key}] .chip.on`)?.textContent || '' } else if (!['group', 'file', 'rub', 'date'].includes(t)) F[key] = (fd.get(key) || '').toString().trim() });
    let d = 0; const dv = fd.get('data'); if (dv) d = Math.round((new Date(dv + 'T00:00') - T0) / 864e5);
    const ti = F[TIK[k]] || RSF[k], open = ['RS2', 'RS3'].includes(k) && !F.empresa && !F.nome, id = nextId(k);
    const r = { id, rs: k, ti: ti.length > 60 ? ti.slice(0, 57) + '…' : ti, eq: [], d, st: open ? 'Pendente' : 'Resolvido', by: 'Ana Costa', files: S.rsFiles || [], rub: fd.get('rub') ? 'Ana Costa' : '' };
    if (k === 'RS10') S.simDone = true; FX[id] = F; R.unshift(r); S.rsFiles = null; go(relHref(id)); toast(`${id} guardado no livro ${k}.`);
  };
  return (<>
    <Bar back={'rs-' + k.toLowerCase()} /><p className="m">Livro de registo {k}</p><h1 className="h mt8">Novo registo</h1><p className="m mt8">{RSF[k]}</p>
    <form onSubmit={submit} style={{ display: 'contents' }}>{sc.map(fld)}<Cta><button className="btn">Guardar registo</button></Cta></form>
  </>);
}

export function Gerar() {
  const g = S.g || (S.g = { step: 0 });
  const back = () => { g.step = 0; render() };
  if (g.step === 0) return (<>
    <Bar back="relatorios" /><h1 className="h">Que relatório?</h1>
    <div className="mt24">{GT.map(([k, t, d]) => <button key={k} className="opt" onClick={() => { g.k = k; g.step = k === 'livro' ? 2 : 1; render() }} style={{ padding: '16px 20px' }}><span className="tx"><span className="b">{t}</span><br /><span className="m">{d}</span></span></button>)}</div>
  </>);
  if (g.step === 2) return (<>
    <BackBtn onClick={back} /><h1 className="h">Que livro?</h1>
    <div className="mt24">{RSK.map(k => <button key={k} className="opt" onClick={() => { g.rs = k; g.step = 1; render() }}><span className="tx"><span className="b">{k}</span> · {RSF[k]}</span></button>)}</div>
  </>);
  const pick = v => {
    const n = S.G.filter(x => x.id.startsWith('D-' + day(0).getFullYear())).length + 1;
    const id = `D-${day(0).getFullYear()}-${String(day(0).getMonth() + 1).padStart(2, '0')}${String.fromCharCode(96 + n)}`;
    S.G.unshift({ id, k: g.k, rs: g.rs, per: +v, base: 0, ti: g.k === 'livro' ? 'Livro de registo' : GT.find(x => x[0] === g.k)[1], signed: false }); go('doc-' + id.toLowerCase()); toast('Relatório gerado.');
  };
  return (<>
    <BackBtn onClick={back} /><h1 className="h">De que período?</h1>
    <div className="mt24">{GP.map(([d, t]) => <button key={d} className="opt" onClick={() => pick(d)}><span className="tx">{t}</span></button>)}</div>
  </>);
}

const findDoc = id => S.G.find(x => x.id.toLowerCase() === id);

export function DocView({ id }) {
  const g = findDoc(id); if (!g) return <NotFound />;
  const { from, recs: rs, keys } = docScope(g), pend = R.filter(r => r.st !== 'Resolvido'), okPct = Math.round(EQ.filter(e => lvl(e) !== 'bad').length / EQ.length * 100);
  const entry = r => <div key={r.id} className="entry" style={{ padding: '16px 0' }}><div className="kv" style={{ minHeight: 0, alignItems: 'flex-start' }}><span className="b">{r.id}</span><span className={r.st === 'Resolvido' ? 'm' : 'bad'}>{r.st}</span></div><Fields r={r} compact /></div>;
  const body = keys.length ? keys.map(k => { const a = rs.filter(r => r.rs === k); return [<p key={'l' + k} className="lbl">{`${k} · ${RSF[k]}`}</p>, a.length ? a.map(entry) : <p key={'e' + k} className="m">Sem registos no período</p>] }) : <p className="m mt24">Sem registos no período.</p>;
  const signed = g.signed === 'digital' || g.signed === 'papel';
  return (<>
    <Bar back="relatorios" right={<XBtnTop v={'doc:' + g.id} icon="down" label="Exportar PDF ou Excel" />} />
    <div className="paper">
      <p className="m">{g.id} · gerado a {fmt(g.base)}</p><h1 className="h mt8">{g.ti}{g.rs ? ' ' + g.rs : ''}</h1>
      <p className="mt16">Loja Rua Direita, Bragança</p><p className="m">UT VIII, 1.ª categoria de risco · Responsável: Ana Costa</p><p className="m">Período: {fmt(from + 1)} a {fmt(g.base)}</p>
      <div className="stats mt40">{[[okPct + '%', 'equipamentos operacionais'], [rs.length, 'registos no período'], [pend.length, 'pendências abertas']].map(([n, l]) => <div key={l}><p className="h">{n}</p><p className="m">{l}</p></div>)}</div>
      {body}
      <p className="lbl">Próximos prazos</p>{[...EQ].filter(e => e.next <= 60).sort((a, b) => a.next - b.next).map(e => <div key={e.id} className="kv"><span>{e.id} · {TY[e.t].n}</span><span className={e.next < 0 ? 'bad' : ''}>{fmt(e.next)}</span></div>)}
      <div className="sig"><div className="ln"></div>{
        g.signed === 'digital' ? <><p><span className="b">Assinado digitalmente por Ana Costa</span>, responsável de segurança</p><p className="m">{fmt(g.base)} · código de verificação {g.id.replace(/\D/g, '').slice(-4)}-7F3A</p></>
          : g.signed === 'papel' ? <><p><span className="b">Assinado em papel por Ana Costa</span>, responsável de segurança</p><p className="m">Cópia digitalizada guardada no arquivo</p></>
            : g.signed === 'imprimir' ? <><p className="bad">Impresso para assinar</p><p className="m">Depois de assinar, carregue a cópia digitalizada.</p></>
              : <><p className="bad">Por assinar</p><p className="m">Responsável de segurança: Ana Costa</p></>}</div>
      <p className="m mt24">Gerado a partir dos registos da app. Conservar durante 10 anos (art. 201.º do RT-SCIE).</p>
    </div>
    <Cta extra={<a className="txt" href={'#imprimir-' + g.id.toLowerCase()}><I n="print" />&nbsp;Ver versão para imprimir</a>}>{
      signed ? <button className="btn" onClick={() => { const u = `https://mdl.pt/r/${g.id.toLowerCase()}`; try { navigator.clipboard.writeText(u).then(() => toast('Link de leitura copiado. Válido durante 7 dias.'), () => toast(u)) } catch { toast(u) } }}><I n="share" />Partilhar com a fiscalização</button>
        : g.signed === 'imprimir' ? <label className="btn"><I n="upload" />Carregar cópia assinada<FileInput accept="image/*,application/pdf" capture="environment" hidden onFiles={() => { g.signed = 'papel'; toast('Cópia assinada guardada.'); render() }} /></label>
          : <a className="btn" href={'#assinar-' + g.id.toLowerCase()}><I n="sig" />Assinar</a>}</Cta>
  </>);
}

export function Assinar({ id }) {
  const g = findDoc(id); if (!g) return <NotFound />;
  return (<>
    <Bar back={'doc-' + id} /><p className="m">{g.ti}{g.rs ? ' ' + g.rs : ''}</p><h1 className="h mt8">Como quer assinar?</h1><p className="m mt16">A lei aceita registos digitais ou em papel.</p>
    <div className="mt24">
      <button className="opt" onClick={() => { g.signed = 'digital'; go('doc-' + g.id.toLowerCase()); toast('Assinado digitalmente.') }} style={{ padding: '16px 20px' }}><span className="tx"><span className="b">Assinar digitalmente</span><br /><span className="m">Na app, como responsável de segurança. Chave Móvel Digital numa próxima versão.</span></span></button>
      <button className="opt" onClick={() => { g.signed = 'imprimir'; go('imprimir-' + g.id.toLowerCase()) }} style={{ padding: '16px 20px' }}><span className="tx"><span className="b">Imprimir e assinar à mão</span><br /><span className="m">Imprime o documento, rubrica e carrega a cópia digitalizada.</span></span></button>
    </div>
  </>);
}

export function Imprimir({ id }) {
  const g = findDoc(id); if (!g) return <NotFound />;
  const { from, recs: rs, keys } = docScope(g), dt = fmt(g.base);
  const tbl = r => <table key={r.id} className="pt"><tbody><tr><th colSpan="2">{r.id}</th></tr>{SCH[r.rs].filter(f => f[2] !== 'group').map(fd => <tr key={fd[0]}><td>{fd[1]}</td><td>{fd[2] === 'rub' ? (r.rub ? 'Rubricado' : '') : fval(r, fd)}</td></tr>)}</tbody></table>;
  return (<>
    <div className="noprint"><Bar back={'doc-' + id} /><p className="m">Versão para imprimir, em A4, Arial 12.</p></div>
    <article className="pdoc">
      <p className="pc"><b>REGISTOS DE SEGURANÇA</b><br />Medidas de Autoproteção · Artigo 201.º do RT-SCIE</p>
      <table className="pt pid"><tbody><tr><td>Entidade</td><td>Loja Rua Direita, Lda</td></tr><tr><td>Edifício</td><td>Rua Direita, Bragança</td></tr><tr><td>Utilização-tipo e categoria</td><td>UT VIII, 1.ª categoria de risco</td></tr><tr><td>Responsável de segurança</td><td>Ana Costa</td></tr><tr><td>Documento</td><td>{g.ti}{g.rs ? ' ' + g.rs : ''}, n.º {g.id}</td></tr><tr><td>Período</td><td>{fmt(from + 1)} a {dt}</td></tr></tbody></table>
      <h2>1. Objeto</h2><p className="pi">O presente documento compila os registos de segurança do edifício identificado, relativos ao período indicado, nos termos do artigo 201.º da Portaria n.º 1532/2008, de 29 de dezembro, na redação em vigor. Os registos e os documentos originais são conservados durante, pelo menos, 10 anos.</p>
      {keys.map((k, i) => { const a = rs.filter(r => r.rs === k); return [<h2 key={'h' + k}>{`${i + 2}. ${k} · ${RSF[k]}`}</h2>, a.length ? a.map(tbl) : <p key={'p' + k} className="pi">Sem registos no período.</p>] })}
      <h2>{keys.length + 2}. Assinaturas</h2><p className="pi">Declaro que os registos acima correspondem às ocorrências e intervenções verificadas no período.</p>
      <p className="pr">Bragança, {dt}</p>
      <div className="psig"><div><div className="pl"></div>O Responsável de Segurança<br />(Ana Costa)</div><div><div className="pl"></div>O Delegado de Segurança<br />(Rui Santos)</div></div>
    </article>
    <Cta extra={<button className="txt" onClick={() => openXSheet('doc:' + g.id)}>Exportar PDF ou Excel</button>}>
      <button className="btn" onClick={() => { try { window.print() } catch { /* sem impressão */ } setTimeout(() => toast('Se a impressão não abrir aqui, abre na app final.'), 400) }}><I n="print" />Imprimir</button>
    </Cta>
  </>);
}

export function RelDet({ id }) {
  const r = R.find(x => x.id.toLowerCase() === id), cw = useRef();
  if (!r) return <NotFound />;
  if (S.closing === r.id) {
    const doclose = () => {
      const txt = (cw.current?.value || '').trim(); const F = getF(r); F.empresa = F.empresa || 'ExtinNorte, Lda'; F.obs = txt || F.obs; r.st = 'Resolvido'; r.files.push(S.ev); r.eq.forEach(x => { const e = byId(x); if (e) e.anom = null }); let msg = `${r.id} resolvido.`;
      if (['RS2', 'RS3'].includes(r.rs)) { const k = r.rs === 'RS3' ? 'RS5' : 'RS4', nid = nextId(k); FX[nid] = { inst: F.inst, ref: S.ev, acao: 'Manutenção corretiva: ' + (txt || r.ti), local: F.local, empresa: F.empresa, funcao: 'Técnico', obs: `Resolve ${r.id}.` }; R.unshift({ id: nid, rs: k, ti: 'Manutenção corretiva: ' + r.ti, eq: r.eq, d: 0, st: 'Resolvido', by: F.empresa, files: [S.ev] }); msg += ` Criámos o ${nid} ligado.` }
      S.closing = null; S.ev = null; render(); toast(msg);
    };
    return (<>
      <BackBtn onClick={() => { S.closing = null; S.ev = null; render() }} /><h1 className="h">Como foi resolvido?</h1>
      <textarea ref={cw} className="mt24" id="cw" placeholder="Ex.: mola substituída pela empresa"></textarea>
      <Drop className="mt16" style={{ minHeight: 120 }} onFiles={n => { S.ev = n[0]; render() }} inputProps={{ accept: 'image/*,application/pdf' }}><I n="upload" /><span>{S.ev || 'Juntar evidência (obrigatório)'}</span></Drop>
      <Cta><button className="btn" onClick={doclose} disabled={!S.ev}>Fechar pendência</button></Cta>
    </>);
  }
  const pend = r.st === 'Pendente', conf = r.st === 'A confirmar';
  let act = null;
  if (pend) act = <Cta extra={<button className="txt" onClick={() => { const again = r.fwd != null; r.fwd = 0; render(); toast(again ? 'Lembrete enviado à empresa.' : 'Enviado à empresa com foto, equipamento, local e descrição.') }}>Enviar à empresa de manutenção</button>}>
    <button className="btn" onClick={() => { S.closing = r.id; render(); window.scrollTo(0, 0) }}>Marcar como resolvido</button></Cta>;
  else if (conf) act = <Cta extra={<button className="txt" onClick={() => { R.splice(R.findIndex(x => x.id === r.id), 1); go('relatorios'); toast('Reporte rejeitado.') }}>Rejeitar</button>}>
    <button className="btn" onClick={() => { r.id = nextId('RS3'); r.st = 'Pendente'; const e = byId(r.eq[0]); if (e) e.anom = r.ti; go(relHref(r.id)); toast('Anomalia confirmada.') }}>Confirmar anomalia</button></Cta>;
  else if (!r.rub) act = <Cta><button className="btn" onClick={() => { r.rub = 'Ana Costa'; render(); toast(`${r.id} rubricado.`) }}><I n="sig" />Rubricar</button></Cta>;
  return (<>
    <Bar back={'rs-' + r.rs.toLowerCase()} /><p className="m">{r.id} · {RSN[r.rs]}</p><h1 className="h mt8">{r.ti}</h1>
    <div className="mt24"><div className="kv"><span className="m">Estado</span><span className={pend || conf ? 'bad' : ''}>{r.st}</span></div>{SCH[r.rs] ? <Fields r={r} /> : null}</div>
    {r.eq.length ? <><p className="lbl">Equipamentos</p>{r.eq.map(x => <Row key={x} href={'eq-' + x.toLowerCase()} main={x} sub={loc(byId(x))} right={<I n="right" />} />)}</> : null}
    {r.rs === 'RS1' ? null : <><p className="lbl">Ficheiros</p>{r.files.length ? r.files.map((n, i) => <button key={i} className="row" onClick={() => toast('Pré-visualização do ficheiro.')}><span className="tx">{n}</span><I n="right" /></button>) : <p className="m">Sem ficheiros.</p>}</>}
    {act}
  </>);
}

export function Arquivo() {
  const a = S.arch || (S.arch = { files: [], done: false });
  const add = n => { a.files = a.files.concat(n); render() };
  const n = a.files.length;
  if (a.done) return (<>
    <div className="spacer"></div><div className="done"><I n="check" /></div><h1 className="h">{n} ficheiro{n > 1 ? 's' : ''} guardado{n > 1 ? 's' : ''}</h1>
    <p className="m mt16">Ficam em Relatórios, em Por organizar. A IA vai transformá-los em registos automaticamente, numa próxima versão.</p>
    <Cta><a className="btn" href="#relatorios">Ver relatórios</a></Cta>
  </>);
  if (!n) return (<>
    <Bar back="relatorios" /><h1 className="h">Carregar ficheiros antigos</h1><p className="m mt16">Relatórios em papel, folhas de serviço, faturas. Não precisa de os classificar.</p>
    <div className="mt24"><SrcOpts onFiles={add} /></div>
  </>);
  return (<>
    <Bar back="relatorios" /><h1 className="h">{n} {plural(n, 'ficheiro')}</h1><p className="m mt16">A IA vai ler cada um e criar o registo certo.</p>
    <div className="mt24">{a.files.map((f, i) => <div key={i} className="row"><span className="tx">{f}</span><button className="ib" onClick={() => { a.files.splice(i, 1); render() }} aria-label="Remover"><I n="x" /></button></div>)}</div>
    <Cta extra={<label className="txt">Adicionar mais<FileInput multiple accept="image/*,application/pdf" hidden onFiles={add} /></label>}>
      <button className="btn" onClick={() => { S.archive = a.files.map(x => ({ n: x, d: 0 })).concat(S.archive); a.done = true; render() }}>Guardar {n} {plural(n, 'ficheiro')}</button>
    </Cta>
  </>);
}

export function Ocorrencia() {
  const u = S.up || (S.up = { step: 0, eq: new Set() }), oq = useRef(), ob = useRef();
  if (u.step === 0) return (<>
    <Bar back="relatorios" /><h1 className="h">O que aconteceu?</h1>
    <textarea ref={oq} className="mt24" id="oq" placeholder="Ex.: fumo no quadro elétrico, extinto com o EXT-02" defaultValue={u.txt || ''}></textarea>
    <Cta><button className="btn" onClick={() => { u.txt = oq.current.value.trim(); if (!u.txt) { oq.current.focus(); return } u.step = 1; render() }}>Continuar</button></Cta>
  </>);
  const save = () => {
    const eq = [...u.eq], id = nextId('RS7'); R.unshift({ id, rs: 'RS7', ti: u.txt, eq, d: 0, st: 'Resolvido', by: 'Ana Costa', files: [] }); let extra = '';
    eq.forEach(x => { const e = byId(x); if (e.t === 'EXT') { e.fora = true; R.unshift({ id: nextId('RS5'), rs: 'RS5', ti: `Recarga de ${x} após utilização`, eq: [x], d: 0, st: 'Pendente', by: 'Regra automática', files: [] }); extra = ' Criámos a pendência de recarga.' } });
    if (ob.current?.checked) { const i8 = nextId('RS8'); R.unshift({ id: i8, rs: 'RS8', ti: 'Juntar cópia do relatório dos bombeiros', eq: [], d: 0, st: 'Pendente', by: 'Regra automática', files: [] }); FX[i8] = { interv: `Intervenção dos bombeiros na ocorrência ${id}`, local: '' }; extra += ` Abrimos o ${i8} para o relatório dos bombeiros.` }
    go('rs-rs7'); toast(`${id} guardado.${extra}`);
  };
  return (<>
    <BackBtn onClick={() => { u.step = 0; render() }} /><h1 className="h">Usou algum equipamento?</h1>
    <div className="mt24">{EQ.filter(e => e.t === 'EXT' || e.t === 'CAR').map(e => <label key={e.id} className="row"><input type="checkbox" defaultChecked={u.eq.has(e.id)} onChange={ev => { if (ev.target.checked) u.eq.add(e.id); else u.eq.delete(e.id) }} /><span className="tx"><span className="b">{e.id}</span><br /><span className="m">{loc(e)}</span></span></label>)}</div>
    <label className="row mt16"><input ref={ob} type="checkbox" id="ob" defaultChecked={u.bomb} /><span className="tx">Vieram os bombeiros</span></label>
    <Cta><button className="btn" onClick={save}>Guardar ocorrência</button></Cta>
  </>);
}
