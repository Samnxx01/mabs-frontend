import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { validarObjetosEntrada } from '../../server-mabs/src/middlewares/security/strictObjectValidation.js';

const code = ts.transpileModule(readFileSync('src/app/utils/normalizarPoliticasJson.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { normalizarPoliticasJson } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

test('convierte el export Mongo y el resultado pasa por el filtro HTTP real sin excepciones de seguridad', () => {
  const raw = [{ _id: { $oid: '0123456789abcdef01234567' }, codigo: 'POLITICA', scope: { tipo: 'TENANT_SUPER_ADMIN', tenantSuperAdmin: { $oid: 'abcdef0123456789abcdef01' } },
    createdAt: { $date: '2026-11-10T12:00:00Z' }, condiciones: { metadata: { ids: [{ $oid: '0123456789abcdef01234567' }] } } }];
  const datos = normalizarPoliticasJson(raw);
  assert.equal(datos[0]._id, '0123456789abcdef01234567');
  assert.equal(datos[0].scope.tenantSuperAdmin, 'abcdef0123456789abcdef01');
  assert.equal(datos[0].createdAt, '2026-11-10T12:00:00.000Z');
  let paso = false;
  validarObjetosEntrada({ originalUrl: '/api/seguridad/politicas-runtime/importacion/preview', body: { datos }, query: {}, params: {} },
    { status: () => { assert.fail('El export normalizado no debe ser rechazado'); } }, (error) => { assert.equal(error, undefined); paso = true; });
  assert.equal(paso, true);
  assert.equal(raw[0]._id.$oid, '0123456789abcdef01234567', 'no modifica el archivo de origen');
  assert.deepEqual(normalizarPoliticasJson(datos), datos, 'normalizar dos veces conserva la revision de la vista previa');
});

test('soporta fechas Extended JSON canonicas', () => {
  assert.equal(normalizarPoliticasJson({ $date: { $numberLong: '0' } }), '1970-01-01T00:00:00.000Z');
});

test('los operadores, wrappers invalidos y contaminacion de prototipo siguen bloqueados', () => {
  for (const raw of [{ $set: {} }, { $where: 'true' }, { $oid: 'invalido' }, { $oid: '0123456789abcdef01234567', extra: true },
    { $date: 'fecha-invalida' }, { $date: { $numberLong: '' } }, JSON.parse('{"__proto__":{"admin":true}}'),
    { 'x.constructor.y': {} }, { condiciones: { 'foo$bar': 'x' } }]) {
    assert.throws(() => normalizarPoliticasJson(raw));
  }
});

test('el filtro HTTP global sigue rechazando operadores sin normalizar', () => {
  let rechazado = false;
  validarObjetosEntrada({ originalUrl: '/api/otra', body: { $set: {} }, query: {}, params: {} },
    { status: (code) => { assert.equal(code, 400); return { json: () => { rechazado = true; } }; } }, () => assert.fail('No debe permitir operadores'));
  assert.equal(rechazado, true);
});
