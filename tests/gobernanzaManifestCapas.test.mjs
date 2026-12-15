import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('fachadas de capas conservan el descubrimiento de endpoints de reglas TG', () => {
  const manifest = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8'));
  for (const componente of ['ReglasActualizarGlobalForm', 'ReglasCrearGlobalForm', 'ReglasDesactivarGlobalForm', 'ReglasEliminarGlobalForm']) {
    const endpoints = new Set(manifest.componentes[componente]?.map((e) => `${e.method} ${e.path}`));
    for (const esperado of [
      'GET /api/config/tenant/global/listar/reglas',
      'GET /api/config/tenant/global/reglas/catalogo',
      'GET /api/config/tenant/global/reglas/tenants',
      'GET /api/seguridad/rutas/mis-acciones',
    ]) assert.ok(endpoints.has(esperado), `${componente} perdió ${esperado}`);
  }
});
