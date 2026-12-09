import { instalarConsolaPrivada } from './consolaPrivada.js';

// Con `npm run dev` la consola del navegador se muestra completa. Los builds desplegados y el servidor
// estático (Node, sin import.meta.env) siguen ofuscando.
if (!import.meta.env?.DEV) instalarConsolaPrivada();
