/* Camadas por cima dos ecrãs: toast, folha (export/import) e pop-up de alertas */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { toastState, useToast, sheetState, useSheet, showSheet, closeSheet, popState, usePop, showPop, closePop, pausePop, resumePop } from './store.js';
import { I } from './ui.jsx';

export function Toast() {
  useToast();
  return <div id="toast" role="status" aria-live="polite" className={toastState.on ? 'on' : ''}>{toastState.text}</div>;
}

export function Sheet() {
  useSheet(); const ref = useRef();
  useLayoutEffect(() => { if (sheetState.node && !sheetState.on && ref.current) { void ref.current.offsetWidth; showSheet() } }, [sheetState.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sheetState.node) return null;
  const on = sheetState.on ? ' on' : '';
  return (<>
    <div className={'sheet-bg' + on} onClick={() => closeSheet()}></div>
    <div ref={ref} key={sheetState.id} className={'sheet' + on} role="dialog" aria-modal="true"><div className="grab"></div>{sheetState.node}</div>
  </>);
}

export function Pop() {
  usePop(); const ref = useRef(), y0 = useRef(null), swiped = useRef(false);
  useLayoutEffect(() => { if (popState.cur && !popState.on && ref.current) { void ref.current.offsetWidth; showPop() } }, [popState.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    /* Deslizar para cima fecha (o dedo pode sair do pop-up) */
    const up = e => { if (y0.current != null && e.clientY - y0.current < -24) { swiped.current = true; closePop() } y0.current = null };
    document.addEventListener('pointerup', up);
    return () => document.removeEventListener('pointerup', up);
  }, []);
  const a = popState.cur;
  const click = e => { e.stopPropagation(); if (swiped.current) { swiped.current = false; return } closePop(!e.target.closest('[data-pop=x]')) };
  return (
    <div id="pop" ref={ref} role="alert" aria-live="assertive" className={popState.on ? 'on' : ''} onClick={click}
      onPointerDown={e => { y0.current = e.clientY }} onMouseEnter={pausePop} onMouseLeave={() => { if (popState.cur) resumePop() }}>
      {a ? <>
        <span className="pic"><I n="fire" /></span>
        <span className="px"><span className="m">Registos · agora{popState.queue.length ? ` · mais ${popState.queue.length}` : ''}</span><span className="b">{a.title}</span><span>{a.body}</span></span>
        <button className="ib" data-pop="x" aria-label="Fechar"><I n="x" /></button><i key={popState.id} className="pbar"></i>
      </> : null}
    </div>
  );
}
