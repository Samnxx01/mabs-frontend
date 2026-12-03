import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = readFileSync('src/app/services/compras/vistasConfigDevolucion.ts', 'utf8');
const js = ts.transpileModule(fuente, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext } }).outputText
  .replace(/export const /g, 'const ').replace(/export function /g, 'function ');
const contexto = vm.createContext({});
vm.runInContext(`${js}\nglobalThis.api = { pathRegistrado, vistaDePestana, PESTANAS_CONFIG_DEVOLUCION };`, contexto);
const { pathRegistrado, vistaDePestana, PESTANAS_CONFIG_DEVOLUCION } = contexto.api;

test('usa el path guardado aunque cuelgue de un padre con otro prefijo (evita «(0)» en el auto-vínculo)', () => {
  const rutas = [{ path: 'inventario', component: 'Inventario', children: [{ path: '/admin/x/configuracion', component: 'ConfiguracionDevolucionesCompra' }] }];
  assert.equal(pathRegistrado(rutas, 'ConfiguracionDevolucionesCompra'), '/admin/x/configuracion');
});

test('en el árbol del panel (sin /admin) usa el path guardado en base de datos', () => {
  const recortada = { path: 'inventario/compras/devoluciones', pathGuardado: '/admin/inventario/compras/devoluciones', component: 'DevolucionesCompra' };
  assert.equal(pathRegistrado([recortada], 'DevolucionesCompra'), '/admin/inventario/compras/devoluciones');
});

test('la pestaña prefiere su propia vista y si no existe usa la de la pantalla', () => {
  const pantalla = { path: '/admin/cfg', component: 'ConfiguracionDevolucionesCompra' };
  const propia = { path: '/admin/cfg/estados', component: 'ConfigDevolucionEstados.tsx' };
  assert.deepEqual({ ...vistaDePestana([pantalla, propia], 'ConfigDevolucionEstados') }, { vista: '/admin/cfg/estados', componente: 'ConfigDevolucionEstados', propia: true });
  assert.deepEqual({ ...vistaDePestana([pantalla], 'ConfigDevolucionEstados') }, { vista: '/admin/cfg', componente: 'ConfiguracionDevolucionesCompra', propia: false });
  assert.equal(vistaDePestana([], 'ConfigDevolucionEstados').vista, undefined);
});

test('un componente registrado en dos paths distintos no se adivina', () => {
  assert.equal(pathRegistrado([{ path: '/a', component: 'C' }, { path: '/b', component: 'C' }], 'C'), undefined);
});

test('cada pestaña tiene su componente propio', () => {
  assert.equal(PESTANAS_CONFIG_DEVOLUCION.length, 7);
  for (const p of PESTANAS_CONFIG_DEVOLUCION) {
    assert.ok(existsSync(`src/app/presentation/pages/admin/devoluciones-config/${p.componente}.tsx`), p.componente);
  }
});
