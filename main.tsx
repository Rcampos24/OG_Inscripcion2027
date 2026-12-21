import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Fuerza HTTPS en producción (la redirección real debe hacerla el servidor; esto es un respaldo)
const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
if (import.meta.env.PROD && window.location.protocol === 'http:' && !isLocalHost) {
  window.location.replace('https://' + window.location.host + window.location.pathname + window.location.search + window.location.hash);
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
