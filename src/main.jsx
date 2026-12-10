import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';
import { S } from './store.js';
import { loadTheme } from './theme.js';
import { registerSW, inAppAlerts } from './lib/notify.js';

loadTheme();
registerSW();
S.anim = true;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/* Ao abrir a app já dentro (não na entrada), mostra os alertas em pop-up */
if (location.hash && !/^#(entrar|login|registo|reportar)$/.test(location.hash)) setTimeout(inAppAlerts, 900);
