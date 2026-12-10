/* Conta: notificações, pop-ups, avisos, espaço e aparência */
import { EQ, R } from '../data.js';
import { S, render, popAlert } from '../store.js';
import { Bar } from '../ui.jsx';
import { notify, dailyAlerts, isIOS, standalone, install } from '../lib/notify.js';
import { applyTheme } from '../theme.js';

const K56 = { minHeight: 56 };

function NotifBlock() {
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const st = perm === 'granted' ? 'Ativas' : perm === 'denied' ? 'Bloqueadas no navegador' : perm === 'unsupported' ? (isIOS && !standalone ? 'Instale primeiro a app' : 'Não suportadas aqui') : 'Desligadas';
  const on = async () => { const ok = await notify('Notificações ativas', 'Vai receber aqui os alertas de prazos e anomalias.', '#alertas'); render(); if (ok) { try { localStorage.removeItem('mdl-last-alert') } catch { /* sem armazenamento */ } setTimeout(dailyAlerts, 2500) } };
  const inst = async () => { const e = install.evt; if (!e) return; e.prompt(); try { await e.userChoice } catch { /* recusado */ } install.evt = null; render() };
  return (<>
    <div className="kv" style={K56}><span>Notificações da app</span><span className={perm === 'granted' ? '' : 'm'}>{st}</span></div>
    {perm !== 'granted' && perm !== 'denied' && perm !== 'unsupported' ? <div className="kv" style={K56}><button className="txt" onClick={on}>Ativar notificações</button></div> : null}
    {perm === 'granted' ? <div className="kv" style={K56}><button className="txt" onClick={() => notify('Manutenção a chegar', 'EXT-03 · Extintor, Piso 1 · Escritório: prazo em 13 dias.', '#eq-ext-03')}>Enviar notificação de teste</button></div> : null}
    {!standalone ? (install.evt
      ? <div className="kv" style={K56}><button className="txt" onClick={inst}>Instalar no ecrã principal</button></div>
      : <div style={{ padding: '12px 0' }}><p className="b">Instalar no ecrã principal</p><p className="m">{isIOS ? 'No Safari, toque em Partilhar e depois em "Adicionar ao ecrã principal". No iPhone as notificações só funcionam com a app instalada.' : 'No menu do navegador, escolha "Instalar app" ou "Adicionar ao ecrã principal".'}</p></div>) : null}
  </>);
}

const Tog = ({ k }) => <input className="tog" type="checkbox" checked={!!S.ch[k]} onChange={e => { S.ch[k] = e.target.checked; render() }} />;

export function Conta() {
  const year = R.filter(r => r.d > -365).length;
  return (<>
    <Bar /><div className="avatar">AC</div><h1 className="h mt24">Ana Costa</h1><p className="m mt8">Responsável de segurança · Loja Rua Direita</p>
    <div className="stats mt40">{[[EQ.length, 'equipamentos'], [R.filter(r => r.st !== 'Resolvido').length, 'pendentes'], [year, 'registos este ano']].map(([n, l]) => <div key={l}><p className="h">{n}</p><p className="m">{l}</p></div>)}</div>
    <p className="lbl">Notificações no telemóvel</p><NotifBlock />
    <p className="lbl">Dentro da app</p>
    <label className="kv" style={K56}><span>Alertas em pop-up</span><Tog k="inapp" /></label>
    <div className="kv" style={K56}><button className="txt" onClick={() => popAlert('Manutenção a chegar', 'EXT-03 · Extintor, Piso 1 · Escritório: prazo em 13 dias.', '#eq-ext-03')}>Ver um alerta de exemplo</button></div>
    <p className="lbl">Outros avisos</p>
    {[['mail', 'E-mail'], ['sms', 'SMS']].map(([k, l]) => <label key={k} className="kv" style={K56}><span>{l}</span><Tog k={k} /></label>)}
    <div className="kv" style={K56}><span>Antecedência</span><span className="m">60, 30, 15, 7 e 0 dias</span></div>
    <p className="lbl">Espaço</p>
    <div className="kv" style={K56}><span>Planta de incêndio</span><span className="m">2 pisos</span></div>
    <a className="kv" href="#arquivo" style={K56}><span>Ficheiros antigos</span><span className="m">{S.archive.length} por organizar</span></a>
    <div className="kv" style={K56}><span>Entidade</span><span className="m">Empresa, UT VIII</span></div>
    <p className="lbl">Aparência</p>
    <div className="chips">{[['', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, l]) => <button key={k} className={'chip ' + ((S.theme || '') === k ? 'on' : '')} onClick={() => { S.theme = k; applyTheme(); render() }}>{l}</button>)}</div>
    <div className="mt24"><a className="txt" href="#entrar">Terminar sessão</a></div><div className="spacer"></div>
  </>);
}
