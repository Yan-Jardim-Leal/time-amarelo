/* Ler QR: manutenção ou anomalia em poucos toques (também o reporte sem conta) */
import { EQ, R, TY, ANOM, byId, loc, nextId, fmt } from '../data.js';
import { S, render, go } from '../store.js';
import { I, Cta, BackBtn, Drop } from '../ui.jsx';

/* Abre o fluxo já com o equipamento escolhido (botão na ficha do equipamento) */
export function startFlow(id) { S.f = { anon: false, eq: id, step: 'choose', files: [] }; S.keepFlow = true; go('ler-qr') }

const fs = v => { const f = S.f; if (v === 'scan') { f.eq = null; f.files = [] } if (v === 'anom' || v === 'mant') f.kind = v; f.step = v; render() };

function save() {
  const f = S.f, e = byId(f.eq);
  if (f.kind === 'anom') {
    if (f.anon) { R.unshift({ id: 'Reporte-' + (R.length + 1), rs: 'RS3', ti: f.pick, eq: [e.id], d: 0, st: 'A confirmar', by: 'Morador, sem conta', files: f.files }) }
    else { const id = nextId('RS3'); R.unshift({ id, rs: 'RS3', ti: f.pick, eq: [e.id], d: 0, st: 'Pendente', by: 'Ana Costa', files: f.files }); e.anom = f.pick; f.msg = `${id}. Pendência aberta e responsável avisado.` }
  } else {
    const id = nextId('RS5'); R.unshift({ id, rs: 'RS5', ti: `${f.pick} de ${e.id}`, eq: [e.id], d: 0, st: 'Resolvido', by: 'ExtinNorte, Lda', files: f.files });
    if (f.ok) { e.last = 0; e.next = TY[e.t].per; e.fora = false; f.msg = `${id}. Próxima manutenção até ${fmt(e.next)}.` }
    else { const i3 = nextId('RS3'); R.unshift({ id: i3, rs: 'RS3', ti: `Reprovado na manutenção`, eq: [e.id], d: 0, st: 'Pendente', by: 'Regra automática', files: [] }); e.anom = 'Reprovado na manutenção'; f.msg = `${id}. Ficou reprovado, abrimos a pendência ${i3}.` }
  }
  f.step = 'done'; render();
}

export function Flow() {
  const f = S.f, e = f.eq && byId(f.eq), anon = f.anon;
  const addFiles = n => { f.files = f.files.concat(n); render() };
  const close = (
    <div className="bar"><a className="ib" href={'#' + (anon ? 'login' : 'inicio')} aria-label="Fechar"><I n="x" /></a>
      {f.step !== 'scan' && f.step !== 'done' ? <button className="txt" onClick={() => fs('scan')}>Ler outro</button> : <span></span>}</div>);
  if (f.step === 'scan') return (<>
    {close}<h1 className="h">{anon ? 'Reportar um problema' : 'Aponte para o QR'}</h1>
    <div className="vf mt24"><p>A câmara abre aqui na app final. Para simular, escolha um equipamento.</p></div>
    <div className="chips mt24">{EQ.map(x => <button key={x.id} className="chip" onClick={() => { Object.assign(f, { eq: x.id, step: anon ? 'anom' : 'choose', files: [], kind: anon ? 'anom' : null }); render() }}>{x.id}</button>)}</div>
    {anon ? null : <Cta extra={<button className="txt" onClick={() => fs('free')}>Equipamento sem QR</button>} />}
  </>);
  if (f.step === 'free') return (<>
    <BackBtn onClick={() => { f.step = 'scan'; render() }} /><h1 className="h">Tire uma foto</h1><p className="m mt16">Diga-nos depois de que equipamento se trata.</p>
    <Drop className="mt24" onFiles={addFiles} inputProps={{ accept: 'image/*' }}><I n="camera" /><span>{f.files.length ? f.files.join(', ') : 'Tirar foto'}</span></Drop>
    <Cta><button className="btn" onClick={() => fs('scan')} disabled={!f.files.length}>Continuar</button></Cta>
  </>);
  const pick = (v, n) => { f.pick = v; f.step = n; render() };
  const who = e ? <p className="m">{e.id} · {TY[e.t].n} · {loc(e)}</p> : null;
  if (f.step === 'choose') return (<>
    {close}{who}<h1 className="h mt8">Manutenção ou anomalia?</h1>
    <div className="mt24"><button className="opt" onClick={() => fs('anom')}><span className="tx b">Anomalia</span><span className="m">Algo não está bem</span></button><button className="opt" onClick={() => fs('mant')}><span className="tx b">Manutenção</span><span className="m">Foi verificado</span></button></div>
  </>);
  if (f.step === 'anom') return (<>
    {close}{who}<h1 className="h mt8">O que se passa?</h1>
    <div className="mt24">{ANOM[e.t].concat('Outro').map(a => <button key={a} className="opt" onClick={() => pick(a, 'photo')}><span className="tx">{a}</span></button>)}</div>
  </>);
  if (f.step === 'mant') return (<>
    {close}{who}<h1 className="h mt8">Que manutenção?</h1>
    <div className="mt24">{['Verificação', 'Manutenção anual', 'Recarga', 'Substituição'].map(a => <button key={a} className="opt" onClick={() => pick(a, 'result')}><span className="tx">{a}</span></button>)}</div>
  </>);
  if (f.step === 'result') return (<>
    {close}{who}<h1 className="h mt8">Ficou aprovado?</h1>
    <div className="mt24"><button className="opt" onClick={() => { f.ok = true; f.step = 'photo'; render() }}><span className="tx">Sim, aprovado</span></button><button className="opt" onClick={() => { f.ok = false; f.step = 'photo'; render() }}><span className="tx">Não, reprovado</span></button></div>
  </>);
  if (f.step === 'photo') {
    const m = f.kind === 'mant';
    return (<>
      {close}{who}<h1 className="h mt8">{m ? 'Junte a folha de serviço' : 'Quer juntar uma foto?'}</h1>
      <Drop className="mt24" onFiles={addFiles} inputProps={{ multiple: true, accept: 'image/*,application/pdf' }}><I n={m ? 'upload' : 'camera'} /><span>{f.files.length ? f.files.join(', ') : m ? 'Foto ou PDF' : 'Tirar foto'}</span></Drop>
      {anon ? <input className="mt16" id="fc" placeholder="E-mail para saber quando ficar resolvido (opcional)" /> : null}
      <Cta><button className="btn" onClick={save}>{m ? 'Guardar' : 'Enviar'}</button></Cta>
    </>);
  }
  /* done */
  return (<>
    <div className="spacer"></div><div className="done"><I n="check" /></div><h1 className="h">{anon ? 'Obrigado' : 'Registo criado'}</h1>
    <p className="m mt16">{anon ? 'O responsável pelo espaço foi avisado.' : f.msg}</p>
    <Cta extra={<button className="txt" onClick={() => fs('scan')}>Ler outro QR</button>}>{anon ? <a className="btn" href="#login">Concluir</a> : <a className="btn" href="#inicio">Concluir</a>}</Cta>
  </>);
}
