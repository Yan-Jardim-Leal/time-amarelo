/* Boas-vindas, entrar e criar conta */
import { useEffect, useRef } from 'react';
import { OB, REG, TY } from '../data.js';
import { S, render, go, toast } from '../store.js';
import { I, Cta, Drop, PlanSvg, SrcOpts, TypeChips } from '../ui.jsx';
import { inAppAlerts, dailyAlerts } from '../lib/notify.js';

const ART = [
  <svg key="0" className="art" viewBox="0 0 320 200" aria-hidden="true"><rect x="118" y="58" width="56" height="128" rx="14" fill="none" stroke="var(--ink)" strokeWidth="2.5" /><path d="M132 58V40h28v18M160 46h22l10 12M146 28v12" fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" /><rect x="186" y="92" width="76" height="76" rx="14" fill="var(--acc)" /><path d="M200 106h16v16h-16zM232 106h16v16h-16zM200 138h16v16h-16zM234 140h6v6h-6zM242 148h6v6h-6z" fill="#f4ede3" /><path d="M174 120h12" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="3 4" /></svg>,
  <svg key="1" className="art" viewBox="0 0 320 200" aria-hidden="true"><rect x="110" y="12" width="100" height="180" rx="18" fill="none" stroke="var(--ink)" strokeWidth="2.5" /><path d="M134 62v-12h12M174 50h12v12M186 102v12h-12M146 114h-12v-12" fill="none" stroke="var(--acc)" strokeWidth="4" strokeLinecap="round" /><rect x="128" y="138" width="64" height="16" rx="8" fill="var(--acc)" /><rect x="128" y="162" width="64" height="16" rx="8" fill="none" stroke="var(--ink)" strokeWidth="2.5" /></svg>,
  <svg key="2" className="art" viewBox="0 0 320 200" aria-hidden="true"><rect x="70" y="40" width="180" height="140" rx="16" fill="none" stroke="var(--ink)" strokeWidth="2.5" /><path d="M70 76h180M110 28v24M210 28v24" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />{[0, 1, 2, 3, 4].map(c => [0, 1, 2].map(r => <circle key={c + '-' + r} cx={100 + c * 30} cy={102 + r * 28} r={c === 3 && r === 1 ? 11 : 4} fill={c === 3 && r === 1 ? 'var(--acc)' : 'var(--mut)'} />))}</svg>];

export function Login() {
  const i = S.ob || 0, last = i === OB.length - 1;
  return (<>
    <div className="bar" style={{ marginLeft: 0 }}><span className="word">Registos</span>{last ? <span></span> : <button className="txt" onClick={() => { S.ob = OB.length - 1; render() }}>Saltar</button>}</div>
    <div className="spacer"></div>{ART[i]}
    <h1 className="h">{OB[i]}</h1>
    <div className="dots">{OB.map((_, k) => <i key={k} className={k === i ? 'on' : ''}></i>)}</div>
    <Cta extra={last ? <><a className="txt" href="#entrar">Já tenho conta</a><a className="txt" href="#reportar">Reportar um problema sem conta</a></> : null}>
      {last ? <a className="btn" href="#registo">Criar conta</a> : <button className="btn" onClick={() => { S.ob = (S.ob || 0) + 1; render() }}>Seguinte</button>}
    </Cta>
  </>);
}

export function Entrar() {
  const em = useRef(), pw = useRef(), show = useRef();
  useEffect(() => { try { localStorage.setItem('mdl-seen', '1') } catch { /* sem armazenamento */ } }, []);
  const submit = e => {
    e.preventDefault(); S.mail = em.current.value;
    if (pw.current.value.length < 8) { toast('Palavra-passe incorreta.'); return }
    go('inicio'); setTimeout(() => { inAppAlerts(); dailyAlerts() }, 900);
  };
  return (<>
    <div className="bar" style={{ marginLeft: 0 }}><span className="word">Registos</span><span></span></div>
    <div className="spacer" style={{ minHeight: 24, flex: .4 }}></div>
    <form onSubmit={submit} style={{ display: 'contents' }}>
      <h1 className="h">Entrar</h1><p className="m mt8">Aceda aos registos de segurança do seu espaço.</p>
      <p className="m b" style={{ margin: '32px 0 8px' }}>E-mail</p><input ref={em} id="em" type="email" defaultValue="ana.costa@exemplo.pt" autoComplete="username" required />
      <p className="m b" style={{ margin: '24px 0 8px' }}>Palavra-passe</p><input ref={pw} id="pw" type="password" defaultValue="exemplo1234" autoComplete="current-password" required minLength={8} />
      <div className="row" style={{ minHeight: 44, border: 0 }}>
        <button ref={show} type="button" className="txt" onClick={() => { const i = pw.current; i.type = i.type === 'password' ? 'text' : 'password'; show.current.textContent = i.type === 'password' ? 'Mostrar' : 'Esconder' }}>Mostrar</button>
        <span className="tx"></span>
        <button type="button" className="txt" onClick={() => toast(`Enviámos um link para repor a palavra-passe para ${em.current?.value || S.mail}.`)}>Esqueci-me</button>
      </div>
      <Cta extra={<><a className="txt" href="#registo">Criar conta</a><a className="txt" href="#reportar">Reportar um problema sem conta</a></>}><button className="btn">Entrar</button></Cta>
    </form>
  </>);
}

export function Registo() {
  const i = S.regStep || 0, s = REG[i], inp = useRef();
  const next = () => {
    const el = inp.current;
    if (el) {
      if (!el.value.trim()) { el.focus(); return }
      if (s.k === 'pass' && el.value.length < 8) { toast('A palavra-passe precisa de 8 caracteres.'); el.focus(); return }
      if (s.k === 'email' && !el.value.includes('@')) { toast('Escreva um e-mail válido.'); el.focus(); return }
      S.reg[s.k] = el.value.trim();
    }
    S.regStep = (S.regStep || 0) + 1; render();
  };
  const back = i
    ? <div className="bar"><button className="ib" onClick={() => { S.regStep--; render() }} aria-label="Voltar"><I n="back" /></button><span className="m">{i + 1} de {REG.length}</span></div>
    : <div className="bar"><a className="ib" href="#login" aria-label="Voltar"><I n="back" /></a><span className="m">1 de {REG.length}</span></div>;
  let body, btn = <button className="btn" onClick={next}>Continuar</button>, extra = null;
  if (s.opts) {
    body = <div className="mt24">{s.opts.map(o => <button key={o} className={'opt ' + (S.reg.tipo === o ? 'on' : '')} onClick={() => { S.reg.tipo = o; render() }}><span className="tx">{o}</span></button>)}</div>;
    btn = <button className="btn" onClick={next} disabled={!S.reg.tipo}>Continuar</button>;
  } else if (s.k === 'planta') {
    body = <Drop className="mt24" onFiles={n => { S.reg.planta = n[0]; render() }} inputProps={{ accept: 'image/*,application/pdf' }}><I n="upload" /><span>{S.reg.planta || 'Escolher ficheiro'}</span></Drop>;
    btn = <button className="btn" onClick={next} disabled={!S.reg.planta}>Continuar</button>;
    extra = <button className="txt" onClick={() => { go('inicio'); toast('Conta criada. Pode carregar a planta mais tarde.') }}>Fazer depois</button>;
  } else if (s.k === 'marcar') {
    const c = {}; S.marks.forEach(m => c[m.t] = (c[m.t] || 0) + 1);
    body = (<>
      <TypeChips className="mt24" on={S.mt} onPick={k => { S.mt = k; render() }} />
      <div className="plan mt16"><PlanSvg f={0} marks onMark={m => { S.marks.push({ ...m, t: S.mt }); render() }} /></div>
      <p className="m mt16">{S.marks.length ? Object.entries(c).map(([k, n]) => `${n} ${n > 1 ? TY[k].pl : TY[k].n.toLowerCase()}`).join(', ') : 'Ainda nenhum equipamento marcado.'}</p>
    </>);
    extra = S.marks.length ? <button className="txt" onClick={() => { S.marks.pop(); render() }}>Desfazer último</button> : null;
  } else if (s.k === 'antigos') {
    const n = S.archive.length - 2;
    body = (<><div className="mt24"><SrcOpts onFiles={names => { S.archive = names.map(x => ({ n: x, d: 0 })).concat(S.archive); toast(`${names.length} ficheiro${names.length > 1 ? 's' : ''} adicionado${names.length > 1 ? 's' : ''}.`); render() }} /></div>
      {n > 0 ? <p className="m mt16">{n} ficheiro{n > 1 ? 's' : ''} pronto{n > 1 ? 's' : ''} a guardar.</p> : null}</>);
    btn = <button className="btn" onClick={() => { go('inicio'); toast('Conta criada' + (S.marks.length ? ` com ${S.marks.length} equipamentos` : '') + '.') }}>{n > 0 ? 'Concluir' : 'Fazer depois'}</button>;
  } else {
    body = <input key={s.k} ref={inp} className="mt24" id="rv" type={s.type || 'text'} defaultValue={S.reg[s.k] || ''} placeholder={s.ph} autoComplete={s.type === 'password' ? 'new-password' : undefined} autoFocus
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); next() } }} />;
  }
  return (<>{back}<h1 className="h">{s.q}</h1>{s.sub ? <p className="m mt16">{s.sub}</p> : null}{body}<Cta extra={extra}>{btn}</Cta></>);
}
