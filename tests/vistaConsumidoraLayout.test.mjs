import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// El árbol del panel llega sin /admin; el backend solo reconoce la vista por el path guardado.
// Enviar el recortado respondía 403 API_SIN_PARAMETRIZAR ("no se resuelve a una sola ruta (0)").
test('las páginas dinámicas se registran como consumidoras con el path guardado', () => {
  const layout = readFileSync('src/app/router/LayoutRoutes.tsx', 'utf8');
  assert.match(layout, /const vistaConsumidora = route\.pathGuardado \|\| routeFullPath;/);
  assert.match(layout, /<MarcadorConsumoVista componente=\{resolvedComponent \|\| route\.component\} ruta=\{vistaConsumidora\}/);
});

test('las rutas del menú de usuario conservan el path guardado', () => {
  const hook = readFileSync('src/app/router/hooks/useLayoutRoutes.ts', 'utf8');
  assert.match(hook, /pathGuardado: tag\.routePath \|\| tag\.ruta\?\.path/);
});
