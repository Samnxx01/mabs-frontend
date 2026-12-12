import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('la importacion registra ambas APIs con el formulario de Politicas runtime', () => {
  const manifest = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8')).componentes.PoliticasRuntimePanel;
  for (const path of ['/api/seguridad/politicas-runtime/importacion/preview', '/api/seguridad/politicas-runtime/importacion/reemplazar']) {
    assert.ok(manifest.some((entry) => entry.method === 'POST' && entry.path === path));
  }
});

test('reemplazar exige una vista previa confirmada y envia su revision', () => {
  const source = readFileSync('src/app/presentation/pages/admin/components/ImportarPoliticasJsonDialog.tsx', 'utf8');
  const hook = readFileSync('src/app/presentation/pages/admin/components/hooks/useImportarPoliticasJson.ts', 'utf8');
  assert.ok(hook.includes('if (!preview || !confirmado || ocupado) return;'));
  assert.ok(hook.includes('reemplazarPoliticasJson(datos, preview.revision)'));
  assert.ok(source.includes('ocupado || !preview || !confirmado'));
  assert.ok(source.includes('Importar JSON'));
});

test('las dos APIs transportan el respaldo como archivo JSON y no como IDs publicos de una operacion CRUD', () => {
  const service = readFileSync('src/app/services/politicasRuntimeService.ts', 'utf8');
  assert.equal(service.split('archivoJson: JSON.stringify(normalizarPoliticasJson(datos))').length - 1, 2);
});
