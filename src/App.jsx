/* Router por hash, moldura (tab bar) e animações de entrada de cada ecrã */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { S, render, useRender, closeSheet, closePop, popState } from './store.js';
import { I } from './ui.jsx';
import { Toast, Sheet, Pop } from './Overlays.jsx';
import { Login, Entrar, Registo } from './screens/Auth.jsx';
import { Inicio, Risco, Pendencias, Alertas } from './screens/Home.jsx';
import { Mapa, EditMap, EqEdit, Lista, Equip, Etiquetas } from './screens/Map.jsx';
import { Flow, startFlow } from './screens/Flow.jsx';
import { Relatorios, RsBook, NovoRS, Gerar, DocView, Assinar, Imprimir, RelDet, Arquivo, Ocorrencia } from './screens/Reports.jsx';
import { Conta } from './screens/Conta.jsx';

const TABN = [['inicio', 'home', 'Início'], ['pendencias', 'alert', 'Pendências'], ['relatorios', 'file', 'Relatórios'], ['mapa', 'map', 'Mapa'], ['conta', 'user', 'Conta']];
const SIMPLE = { inicio: Inicio, pendencias: Pendencias, mapa: Mapa, lista: Lista, etiquetas: Etiquetas, relatorios: Relatorios, conta: Conta, risco: Risco, alertas: Alertas, arquivo: Arquivo, ocorrencia: Ocorrencia };
const PARENT = { lista: 'mapa', etiquetas: 'mapa', risco: 'inicio', alertas: 'inicio', arquivo: 'relatorios', ocorrencia: 'relatorios' };

/* Decide o ecrã a partir do hash: [conteúdo, separador ativo, sem tab bar] */
function resolve(h) {
  // devolve [ecrã, separador, solo]; a lista é só um formato de retorno, não uma lista de elementos
  // oxlint-disable react/jsx-key
  const auth = { login: Login, entrar: Entrar, registo: Registo };
  if (auth[h]) { const C = auth[h]; return [<C />, h, true] }
  if (h === 'ler-qr' || h === 'reportar') { if (!S.f) S.f = { anon: h === 'reportar', step: 'scan', files: [] }; return [<Flow />, h, true] }
  if (h.startsWith('eq-')) return [<Equip id={h.slice(3).toUpperCase()} onFlow={startFlow} />, 'mapa'];
  if (h.startsWith('rel-')) return [<RelDet id={h.slice(4)} />, 'relatorios'];
  if (h.startsWith('rs-')) return [<RsBook k={h.slice(3)} />, 'relatorios'];
  if (h.startsWith('doc-')) return [<DocView id={h.slice(4)} />, 'relatorios'];
  if (h.startsWith('assinar-')) return [<Assinar id={h.slice(8)} />, 'relatorios', true];
  if (h.startsWith('imprimir-')) return [<Imprimir id={h.slice(9)} />, 'relatorios', true];
  if (h === 'editar-mapa') return [<EditMap />, 'mapa'];
  if (h.startsWith('editar-')) return [<EqEdit id={h.slice(7).toUpperCase()} />, 'mapa', true];
  if (h === 'gerar') return [<Gerar />, 'relatorios', true];
  if (h.startsWith('novo-rs')) return [<NovoRS k={h.slice(5)} />, 'relatorios', true];
  const C = SIMPLE[h] || Inicio;
  return [<C />, PARENT[h] || h, h === 'arquivo' || h === 'ocorrencia'];
  // oxlint-enable react/jsx-key
}

/* Ao mudar de hash: limpa o estado temporário dos fluxos, como no protótipo */
let lastH = location.hash;
function route() {
  const h = location.hash;
  if (h !== lastH) {
    S.anim = true; closeSheet(true);
    if (h === '#entrar') { try { sessionStorage.removeItem('mdl-pop') } catch { /* sem armazenamento */ } }
    if (!S.keepFlow) S.f = null; S.keepFlow = false;
    S.closing = null; S.ev = null; S.q = ''; S.sent = false;
    if (h !== '#ocorrencia') S.up = null; if (h !== '#arquivo') S.arch = null; if (h !== '#registo') S.regStep = 0; if (h !== '#gerar') S.g = null;
    S.delArm = null; lastH = h;
  }
  render(); window.scrollTo(0, 0);
}

export default function App() {
  const v = useRender();
  useEffect(() => {
    window.addEventListener('hashchange', route);
    const key = e => { if (e.key === 'Escape') { closeSheet(); if (popState.cur) closePop() } };
    document.addEventListener('keydown', key);
    return () => { window.removeEventListener('hashchange', route); document.removeEventListener('keydown', key) };
  }, []);

  let seen = false; try { seen = !!localStorage.getItem('mdl-seen') } catch { /* sem armazenamento */ }
  const h = (location.hash.slice(1) || (seen ? 'entrar' : 'login')).toLowerCase();
  const [body, cur, solo] = resolve(h);
  const wide = h === 'inicio' || h === '' || h.startsWith('imprimir-');

  /* Os elementos do ecrã entram com animação quando muda o ecrã ou o título (passos dos fluxos) */
  const shell = useRef(), mem = useRef({ ttl: null, cur: null, v: -1 });
  const [anim, setAnim] = useState({ k: 0, cls: '' });
  useLayoutEffect(() => {
    const m = mem.current, ttl = shell.current?.querySelector('.h')?.textContent;
    if (v === m.v && anim.cls) return; // render pedido pela própria animação
    if (S.anim || ttl !== m.ttl) {
      const tab = S.anim && cur !== m.cur;
      S.anim = false; m.ttl = ttl; m.cur = cur; m.v = v;
      setAnim(a => ({ k: a.k + 1, cls: 'anim' + (tab ? ' tabchg' : '') }));
    } else {
      m.ttl = ttl; m.cur = cur;
      if (anim.cls) { m.v = -1; setAnim(a => ({ ...a, cls: '' })) }
    }
  }); // sem dependências de propósito: corre a cada render e só pede novo render quando muda o ecrã

  return (<>
    <div key={anim.k} ref={shell} className={[solo ? 'solo' : '', anim.cls].filter(Boolean).join(' ')}>
      <main className="main"><div className={'col ' + (wide ? 'wide' : '')}>{body}</div></main>
      <nav className="tabs">{TABN.map(([th, ic, l]) => <a key={th} className={cur === th ? 'on' : ''} href={'#' + th} aria-label={l} title={l}><I n={ic} /></a>)}</nav>
    </div>
    <Toast /><Pop /><Sheet />
  </>);
}
