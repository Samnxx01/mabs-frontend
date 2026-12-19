import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { SourceTextModule } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

test('el identificador de perfil funciona sin HTTP, almacenamiento, router ni React', async () => {
  function cargar(ruta) {
    const codigo = readFileSync(new URL('../src/app/' + ruta + '.ts', import.meta.url), 'utf8');
    return new SourceTextModule(stripTypeScriptTypes(codigo));
  }
  const perfil = cargar('application/gobernanza/perfilCorporativo');
  await perfil.link(spec => {
    assert.equal(spec, '../../utils/normalizeMongoId');
    return cargar('utils/normalizeMongoId');
  });
  await perfil.evaluate();
  const resolver = perfil.namespace.resolvePerfilCorporativoApiId;
  const id = '0123456789abcdef01234567';
  const uuid = '12345678-abcd-1234-aaaa-0123456789ab';
  assert.equal(resolver({ perfilCorporativoId: uuid, id }), uuid);
  assert.equal(resolver({ _id: id }), id);
  assert.equal(resolver({ id: { $oid: id } }), id);
  assert.equal(resolver({ id: 'incorrecto' }), '');
  assert.equal(resolver(null), '');
});
