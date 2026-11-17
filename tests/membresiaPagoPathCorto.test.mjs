import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function service(refGuardado) {
  const source = readFileSync('src/app/services/referralAttributionService.ts', 'utf8')
    .replaceAll('import.meta.env', '({})');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dependencies = {
    '@/app/services/api': {},
    '@/app/services/governedNavigation': { getGovernedPath: () => '/membresia/pago' },
    '@/app/services/publicAttributionParams': {
      resolvePublicAttributionContext: () => ({ ref: refGuardado }),
    },
  };
  const context = vm.createContext({ exports: {}, URLSearchParams,
    window: { location: { origin: 'https://tienda.test' } },
    require(name) { assert.ok(name in dependencies, name); return dependencies[name]; },
  });
  vm.runInContext(compiled, context);
  return context.exports;
}

const invitation = { jwtReferido: 'invitacion', guestSessionId: 'guest', originType: 'membresia' };

test('CTA de afiliados usa la ruta corta cuando la invitación está guardada', () => {
  assert.equal(service('invitacion').buildMembresiaPagoPathCorto(invitation), '/membresia/pago');
});

test('sin invitación guardada o con otra invitación conserva el token y sus parámetros', () => {
  for (const stored of ['', 'otra-invitacion']) {
    const path = service(stored).buildMembresiaPagoPathCorto(invitation);
    const url = new URL(path, 'https://tienda.test');
    assert.equal(url.pathname, '/membresia/pago/invitacion');
    assert.equal(url.searchParams.get('guestSessionId'), 'guest');
    assert.equal(url.searchParams.get('flow'), 'referidos');
  }
});
