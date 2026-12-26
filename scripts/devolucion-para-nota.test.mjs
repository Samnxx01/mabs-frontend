// Reglas puras del selector de devolución en las notas de compra: opciones, exclusiones y aviso de despacho.
// Comprueba además que el módulo no importa HTTP ni React (se carga en un contexto vm sin `require`).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/compras/devolucionParaNota.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const d = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));

const DEV = [
  { id: 'a', numero: 'DC-2026-000001', estadoCodigo: 'BORRADOR', totalTexto: '$ 2.975', creadaTexto: '25/12/26' },
  { id: 'b', numero: 'DC-2026-000002', estadoCodigo: 'despachada', totalTexto: '$ 10', creadaTexto: '' },
  { id: 'c', numero: 'DC-2026-000003', estadoCodigo: 'ANULADA', totalTexto: '$ 5', creadaTexto: '' },
];

test('el dominio no importa servicios HTTP, React ni storage', () => {
  assert.doesNotMatch(fuente, /^import /m);
  assert.doesNotMatch(fuente, /\b(apiFetch|localStorage|useState)\b/);
});

test('opciones: número · estado · total, sin anuladas', () => {
  assert.deepEqual(plano(d.opcionesDevolucionNota(DEV)), [
    { valor: 'a', etiqueta: 'DC-2026-000001 · BORRADOR · $ 2.975 · 25/12/26' },
    { valor: 'b', etiqueta: 'DC-2026-000002 · DESPACHADA · $ 10' },
  ]);
});

test('opciones: conserva la elegida aunque esté excluida', () => {
  assert.equal(d.opcionesDevolucionNota(DEV, 'c').length, 3);
});

test('aviso solo cuando la elegida no está despachada', () => {
  assert.match(d.avisoDevolucionNota(DEV, 'a'), /BORRADOR.*DESPACHADA/);
  assert.equal(d.avisoDevolucionNota(DEV, 'b'), null);
  assert.equal(d.avisoDevolucionNota(DEV, ''), null);
  assert.equal(d.avisoDevolucionNota(DEV, 'zzz'), null);
  for (const e of ['NOTA_CREDITO_RECIBIDA', 'CERRADA']) assert.equal(d.devolucionDespachada(e), true);
});
