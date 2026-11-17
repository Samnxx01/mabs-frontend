import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/app/hooks/useMiMembresia.ts', import.meta.url), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replace('export function', 'function').replace('export default useMiMembresia;', '');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;

function evaluar(membresia) {
  let estado = 0;
  let suscripciones = 0;
  const ctx = vm.createContext({ exports: {},
    useAuth: () => ({ isAuthenticated: true }),
    useState: () => [estado++ === 0 ? { membresia } : false, () => {}],
    useCallback: fn => fn, useEffect: () => {},
    useMembresiaRealtime: () => {}, useGobernanzaRealtime: () => suscripciones++,
  });
  vm.runInContext(js, ctx);
  return { resultado: ctx.useMiMembresia(), suscripciones: () => suscripciones };
}

test('no muestra aviso para pago opcional ni modifica el estado de la membresia', () => {
  const miembro = { activa: false, requiereRenovacion: true, pagoOpcional: true };
  const ctx = evaluar(miembro);
  assert.equal(ctx.resultado.inactiva, false);
  assert.equal(ctx.resultado.datos.membresia.activa, false);
  assert.equal(ctx.suscripciones(), 1);
});

test('el aviso obligatorio se conserva sin la excepcion y desaparece al activar', () => {
  assert.equal(evaluar({ activa: false, requiereRenovacion: true, pagoOpcional: false }).resultado.inactiva, true);
  assert.equal(evaluar({ activa: true, requiereRenovacion: true }).resultado.inactiva, false);
  assert.equal(evaluar(null).resultado.inactiva, false);
});
