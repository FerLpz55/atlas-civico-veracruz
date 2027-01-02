import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './styles.css';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Falta el elemento #root en index.html.');

let isFramed = false;
try {
  isFramed = window.self !== window.top;
} catch {
  isFramed = true;
}

if (isFramed) {
  const shell = document.createElement('main');
  shell.className = 'frame-guard-shell';

  const box = document.createElement('div');
  box.className = 'frame-guard-box';

  const heading = document.createElement('h1');
  heading.textContent = 'Atlas Cívico Veracruz';

  const message = document.createElement('p');
  message.textContent =
    'Por seguridad, este visor interactivo no se muestra incrustado dentro de otro sitio. Ábrelo directamente en su propia ventana.';

  const link = document.createElement('a');
  link.className = 'frame-guard-link';
  link.href = window.location.href;
  link.target = '_top';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Abrir visor completo';

  box.append(heading, message, link);
  shell.appendChild(box);
  rootEl.replaceChildren(shell);
} else {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary variant="app">
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}
