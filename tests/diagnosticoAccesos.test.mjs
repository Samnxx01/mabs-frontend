import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync('src/app/services/admin/diagnosticoAccesosService.ts', 'utf8');
const js = ts.transpileModule(source, { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
} }).outputText;

async function simular(respuesta, pasos) {
  const context = vm.createContext({
    URL: {
      createObjectURL: blob => { pasos.push(blob); return 'blob:local'; },
      revokeObjectURL: url => pasos.push(url),
    },
    document: { createElement: () => ({ click() { pasos.push(this.download); } }) },
    setTimeout: fn => fn(),
  });
  const service = new vm.SourceTextModule(js, { context, initializeImportMeta(meta) { meta.env = {}; } });
  await service.link(name => {
    assert.equal(name, '../api');
    return new vm.SyntheticModule(['apiFetch'], function () {
      this.setExport('apiFetch', async (ruta, opciones) => {
        assert.equal(ruta, '/api/seguridad/rutas/diagnostico-accesos');
        assert.equal(opciones.method, 'GET');
        assert.equal(opciones.useAuth, true);
        assert.equal(opciones.responseType, 'raw');
        return respuesta;
      });
    }, { context });
  });
  await service.evaluate();
  return service.namespace.descargarDiagnosticoAccesos();
}

test('la descarga se solicita con sesión, guarda el archivo y libera la URL temporal', async () => {
  const pasos = [];
  await simular({ ok: true, headers: { get: () => 'application/json' }, blob: () => 'datos' }, pasos);
  assert.deepEqual(pasos, ['datos', 'diagnostico-accesos.json', 'blob:local']);
});

test('no se descargan respuestas de rechazo o de redirección a login', async () => {
  const pasos = [];
  await assert.rejects(simular({ ok: false }, pasos), /inválida/);
  await assert.rejects(simular({ ok: true, headers: { get: () => 'text/html' } }, pasos), /inválida/);
  assert.deepEqual(pasos, []);
});
