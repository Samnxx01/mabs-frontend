import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/app/services/referralAttributionService.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source.replaceAll('import.meta.env', '({})'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function load(request, timedOut = false) {
    const controller = new AbortController();
    if (timedOut) controller.abort();
    const exports = {};
    vm.runInNewContext(compiled, {
        exports, URLSearchParams,
        AbortSignal: { timeout: ms => { assert.equal(ms, 30_000); return controller.signal; } },
        require: () => ({
            apiFetch: request,
            getGovernedPath: () => '/membresia/pago',
            resolvePublicAttributionContext: () => ({}),
            persistAttributionForReferidosFlow() {},
            esTokenReferidoAtribucionValido: () => true,
        }),
    });
    return exports;
}

test('tras limpiar sesión, genera el enlace como visitante con plazo y sin credenciales privadas', async () => {
    const calls = [];
    const service = load(async (url, options) => {
        calls.push({ url, options });
        return { jwtReferido: 'invitacion', guestSessionId: 'visitante' };
    });
    const result = await service.resolverAccesoUnirmePipelineA({});
    assert.equal(result.ok, true);
    assert.match(result.path, /invitacion/);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /padre-defecto$/);
    assert.equal(calls[0].options.useAuth, false);
    assert.ok(calls[0].options.signal);
});

test('una espera agotada termina con mensaje y permite reintentar', async () => {
    const service = load(async () => { throw new Error('canceled'); }, true);
    const result = await service.resolverAccesoUnirmePipelineA({});
    assert.equal(result.ok, false);
    assert.match(result.mensaje, /30 segundos/);
});

test('una respuesta sin token no navega al checkout', async () => {
    const result = await load(async () => ({})).resolverAccesoUnirmePipelineA({});
    assert.equal(result.ok, false);
    assert.equal(result.path, null);
});
