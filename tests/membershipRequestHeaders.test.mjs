import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = (source) => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
function headers(sesion) {
  const code = compile(readFileSync('src/app/utils/membershipRequestHeaders.ts', 'utf8'))
    .replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');
  const context = vm.createContext({ getAuthToken: () => sesion, TOKEN_CENTINELA: 'cookie' });
  vm.runInContext(`${code}\nglobalThis.headers = membershipRequestHeaders;`, context);
  return context.headers('token-de-referido', 'guest');
}

const source = ts.createSourceFile('api.ts', readFileSync('src/app/services/api.ts', 'utf8'), ts.ScriptTarget.Latest, true);
const declaracionDe = (nombre) => source.statements.find((statement) => ts.isVariableStatement(statement)
  && statement.declarationList.declarations.some((item) => item.name.getText(source) === nombre));
// buildSafeHeaders depende de esNombreEnviable (mismo archivo) y de la cadena de componentes (dependencia externa simulada).
const declaration = declaracionDe('buildSafeHeaders');
const context = vm.createContext({
  TOKEN_CENTINELA: 'cookie',
  window: { location: { pathname: '/perfil' } },
  getVistaConsumidoraActual: () => '/perfil',
  getCadenaComponentes: () => [],
});
vm.runInContext(`${compile(declaracionDe('esNombreEnviable').getText(source))}\n${compile(declaration.getText(source))}\nglobalThis.build = buildSafeHeaders;`, context);

test('sesion y referido viajan en cabeceras diferentes', () => {
  const result = headers('token-de-sesion');
  assert.equal(result.referidos, 'token-de-referido');
  assert.equal(result.metasploit, 'token-de-sesion');
  assert.equal(result.Authorization, 'Bearer token-de-sesion');
  assert.equal(result['x-guest-session-id'], 'guest');
});

test('cookie y visitante nunca colocan el referido en Authorization', () => {
  for (const session of ['cookie', null]) {
    const result = headers(session);
    assert.equal(result.referidos, 'token-de-referido');
    assert.equal(result.Authorization, undefined);
    assert.equal(result.metasploit, undefined);
  }
});

test('apiFetch usa solo la credencial de sesion para Authorization aunque reciba un referido', () => {
  const result = context.build({ referidos: 'referido', Authorization: 'Bearer referido' }, true, 'sesion');
  assert.equal(result.Authorization, 'Bearer sesion');
  assert.equal(result.referidos, 'referido');
});

test('apiFetch no transforma la invitacion en token de sesion en modo anonimo o cookie', () => {
  for (const [useAuth, session] of [[false, 'sesion'], [true, 'cookie'], [true, null]]) {
    const result = context.build({ referidos: 'referido', Authorization: 'Bearer referido' }, useAuth, session);
    assert.equal(result.Authorization, undefined);
    assert.equal(result.metasploit, undefined);
    assert.equal(result.referidos, 'referido');
  }
});
