import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function cargar(ruta) {
  const source = fs.readFileSync(new URL(ruta, import.meta.url), 'utf8');
  const codigo = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const modulo = { exports: {} };
  vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports, URL, encodeURIComponent });
  return modulo.exports;
}
const TOKEN = 'pid2_' + 'A'.repeat(38);

test('los helpers transportan el ID cifrado sin decodificarlo ni descartar su formato', () => {
  const api = cargar('../src/app/utils/entityPublicId.ts');
  const mongo = cargar('../src/app/utils/normalizeMongoId.ts');
  assert.equal(api.isOpaqueDocumentId(TOKEN), true);
  assert.equal(api.resolveEntityPublicId({ iud: TOKEN }), TOKEN);
  assert.equal(api.encodePublicIdForPath(TOKEN), TOKEN);
  assert.equal(mongo.normalizeMongoId({ iud: TOKEN }), TOKEN);
  assert.equal(mongo.normalizeMongoId('pid2_invalido'), '');
});

test('la grabadora canoniza el ID cifrado y no persiste IDs por registro en el catalogo de APIs', () => {
  const api = cargar('../src/app/services/grabadoraEndpoints.ts');
  assert.equal(api.normalizarEndpoint(`/api/roles/roles/${TOKEN}/acciones?privado=1`), '/api/roles/roles/:id/acciones');
});
