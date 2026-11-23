import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/presentation/components/admin/adminMenuExpansion.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { reconcileMenuExpansion, expandActiveMenuBranch } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const tree = [
  { id: 'gobernanza', path: '/gobernanza', children: [
    { id: 'roles', path: '/roles', children: [{ id: 'editor', path: '/roles/editor', children: [] }] },
  ] },
  { id: 'inventario', path: '/inventario', children: [{ id: 'stock', path: '/stock', children: [] }] },
];
const activeEditor = node => node.path === '/roles/editor';

test('una actualización de permisos conserva secciones abiertas y cierres manuales', () => {
  const previous = { gobernanza: true, roles: false, inventario: true };
  assert.deepEqual(reconcileMenuExpansion(structuredClone(tree), previous, activeEditor), previous);
});
test('al abrir directamente una ruta restaura todos sus antecesores', () => {
  assert.deepEqual(reconcileMenuExpansion(tree, {}, activeEditor), { gobernanza: true, roles: true, inventario: false });
});
test('navegar abre el recorrido del destino y conserva otras secciones', () => {
  assert.deepEqual(expandActiveMenuBranch(tree, { gobernanza: false, roles: false, inventario: true }, activeEditor), {
    gobernanza: true, roles: true, inventario: true,
  });
});
test('retira el estado de nodos eliminados sin reabrir secciones cerradas', () => {
  assert.deepEqual(reconcileMenuExpansion([tree[1]], { gobernanza: true, roles: true, inventario: false }, () => false), { inventario: false });
});
test('una nueva sección no relacionada no se abre por una actualización', () => {
  assert.deepEqual(reconcileMenuExpansion(tree, { gobernanza: true, roles: false }, () => false), {
    gobernanza: true, roles: false, inventario: false,
  });
});
