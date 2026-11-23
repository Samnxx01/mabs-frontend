import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// La lógica de Parámetros de Gobernanza se separó de la vista: pantalla, hook principal y módulos de hooks/gobernanza.
const ARCHIVOS = {
  cargarReglaSeleccionada: 'src/app/hooks/gobernanza/useGobernanzaReglasEffects.ts',
  loadDeltaForRule: 'src/app/hooks/gobernanza/crearHerenciasGobernanza.ts',
};
const FUENTES = [
  'src/app/presentation/pages/admin/ParametrosGobernanza.tsx',
  'src/app/hooks/useParametrosGobernanza.ts',
  ...new Set(Object.values(ARCHIVOS)),
];
const source = FUENTES.map((f) => readFileSync(f, 'utf8')).join('\n');

function functionSource(name) {
  const file = ARCHIVOS[name];
  const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let result;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) result = node.initializer.getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(result, `No se encontro ${name}`);
  return result;
}

test('seleccionar el SA consulta reglas sin sincronizar ni escribir automaticamente', () => {
  const body = functionSource('cargarReglaSeleccionada');
  assert.match(body, /refreshReglasCatalogoPorSaActualizar/);
  assert.doesNotMatch(body, /apiFetch|method:\s*['"](?:PUT|POST|DELETE|PATCH)|toast\.|invalidarReglasCache/);
  assert.doesNotMatch(source, /_sincronizarDesdeSeleccion|reglasDiosAutoSyncRef/);
});

test('la verificacion delta es de lectura y no genera avisos de exito por cada carga', () => {
  const body = functionSource('loadDeltaForRule');
  // La llamada HTTP vive en el servicio; el componente solo la invoca y esa función debe ser de lectura (GET).
  assert.match(body, /getConfigTenantReglasGlobalesDelta\(/);
  assert.doesNotMatch(body, /apiFetch/);
  const servicio = readFileSync('src/app/services/admin/parametrosGobernanzaService.ts', 'utf8');
  const inicio = servicio.indexOf('export const getConfigTenantReglasGlobalesDelta');
  assert.ok(inicio >= 0, 'No se encontro getConfigTenantReglasGlobalesDelta en el servicio');
  const siguiente = servicio.indexOf('export const ', inicio + 10);
  const funcionServicio = servicio.slice(inicio, siguiente < 0 ? undefined : siguiente);
  assert.match(funcionServicio, /method:\s*'GET'/);
  assert.doesNotMatch(body, /toast\.(success|info|warning)/);
  const errors = body.match(/toast\.error\([^;]+;/g) || [];
  assert.equal(errors.length, 2);
  errors.forEach((call) => assert.match(call, /toastId:\s*'verificacion-regla-sa'/));
});
