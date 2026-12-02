import './app/observability/instalarConsolaPrivada.js';
import { instalarNavegacionPrivada } from '@/app/router/navegacionPrivada';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import LoadingProvider from './app/providers/LoadingProvider.jsx';
import { ThemeProvider } from 'next-themes';
import { sincronizarPaletaAntesDeMontarReact } from '@/app/bootstrap/sincronizarPaletaBootstrap';
import { instalarGuardiaDominios } from '@/app/services/dominiosPermitidosService';
import { reportarErrorFrontend, registrarEntornoNewRelic } from '@/app/observability/newRelicBrowser';

/**
 * Los traductores automáticos del navegador (Chrome/Google Translate) envuelven los textos en nodos <font> y React
 * después intenta quitar/insertar nodos que ya no están donde los dejó: "Failed to execute 'removeChild' on 'Node'".
 * Si el nodo ya no es hijo de su padre, la operación se ignora en vez de romper la pantalla.
 * Ver https://github.com/facebook/react/issues/11538
 */
if (typeof Node === 'function' && Node.prototype) {
  const quitarHijoOriginal = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, hijo: T): T {
    if (hijo.parentNode !== this) return hijo;
    return quitarHijoOriginal.call(this, hijo) as T;
  };
  const insertarAntesOriginal = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, nuevo: T, referencia: Node | null): T {
    if (referencia && referencia.parentNode !== this) return nuevo;
    return insertarAntesOriginal.call(this, nuevo, referencia) as T;
  };
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Failed to find the root element');
}

instalarNavegacionPrivada(window);
registrarEntornoNewRelic();
// Guardia de dominios del cliente HTTP único: valida hosts salientes contra apisdominios y se refresca por socket.
instalarGuardiaDominios();

void (async (): Promise<void> => {
  /** Evita pintar pantallas públicas/login con valores del stylesheet antes de corroborar servidor. */
  await sincronizarPaletaAntesDeMontarReact(15000);

  const root = createRoot(rootElement, {
    onUncaughtError: (error, errorInfo) => {
      reportarErrorFrontend(error, {
        reactErrorType: 'uncaught',
        reactComponentStack: errorInfo.componentStack || 'no-disponible',
        browserPathname: window.location.pathname,
        browserUrl: window.location.href,
      });
    },
    onCaughtError: (error, errorInfo) => {
      reportarErrorFrontend(error, {
        reactErrorType: 'caught',
        reactComponentStack: errorInfo.componentStack || 'no-disponible',
        browserPathname: window.location.pathname,
        browserUrl: window.location.href,
      });
    },
    onRecoverableError: (error, errorInfo) => {
      reportarErrorFrontend(error, {
        reactErrorType: 'recoverable',
        reactComponentStack: errorInfo.componentStack || 'no-disponible',
        browserPathname: window.location.pathname,
        browserUrl: window.location.href,
      });
    },
  });

  root.render(
    <StrictMode>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <LoadingProvider>
          <App />
        </LoadingProvider>
      </ThemeProvider>
    </StrictMode>,
  );
})();
