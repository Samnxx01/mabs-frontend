import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync('src/app/utils/registroNavigation.ts', 'utf8');
const context = vm.createContext({ exports: {}, URLSearchParams });
vm.runInContext(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, context);
const { resolverRolRegistro, prepararRegistroSinParametros, REGISTRO_INVITADO_STATE } = context.exports;

test('registro invitado usa navegación sin parámetros y conserva el rol al recargar', () => {
  const limpio = prepararRegistroSinParametros('/registro', '', REGISTRO_INVITADO_STATE);
  assert.equal(limpio.search, '');
  assert.equal(resolverRolRegistro('', JSON.parse(JSON.stringify(limpio.state))), 'INVITADO');
});

test('enlaces antiguos se limpian completos sin perder el rol ni el estado previo', () => {
  const limpio = prepararRegistroSinParametros('/registro', '?rolCorporativo=INVITADO&ref=referido&originId=interno', { origen: 'login' });
  assert.equal(limpio.pathname, '/registro');
  assert.equal(limpio.search, '');
  assert.equal(limpio.state.origen, 'login');
  assert.equal(resolverRolRegistro('', limpio.state), 'INVITADO');
});

test('los parámetros o estados no habilitan roles administrativos', () => {
  for (const value of ['ADMIN', 'DIOS', '', undefined]) {
    assert.equal(resolverRolRegistro('', { registro: { rolCorporativo: value } }), 'CLIENTE');
    assert.equal(resolverRolRegistro('?rolCorporativo=' + String(value || ''), null), 'CLIENTE');
  }
});
