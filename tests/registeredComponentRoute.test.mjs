import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/router/registeredComponentRoute.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { registeredComponentRoute: resolve, rutaVistaConsumidora } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('resuelve el formulario público con padres absolutos e hijos relativos', () => {
  const routes = [{ path: '/admin/inventory', component: '', children: [
    { path: '/admin/inventory/ventas', component: '', children: [
      { path: 'detalle-producto', component: 'DetalleProducto' },
    ] },
  ] }];
  assert.equal(resolve(routes, 'DetalleProducto'), '/admin/inventory/ventas/detalle-producto');
});

test('no selecciona arbitrariamente entre varios formularios del mismo componente', () => {
  assert.equal(resolve([
    { path: '/detalle', component: 'DetalleProducto' },
    { path: '/otro', component: 'DetalleProducto' },
  ], 'DetalleProducto'), undefined);
  assert.equal(resolve([], 'DetalleProducto'), undefined);
});

test('deduplica rutas y admite el nombre con extensión', () => {
  assert.equal(resolve([
    { path: '/detalle/', component: 'DetalleProducto.tsx' },
    { path: 'detalle', component: 'DetalleProducto' },
  ], 'DetalleProducto'), '/detalle');
});

test('una página del panel pide sus APIs con la ruta completa, no con la relativa de React Router', () => {
  assert.equal(rutaVistaConsumidora('/admin/pedidos-aprobados', 'pedidos-aprobados', 'admin'), '/admin/pedidos-aprobados');
  assert.equal(rutaVistaConsumidora(undefined, 'pedidos-aprobados', 'admin'), '/admin/pedidos-aprobados');
  assert.equal(rutaVistaConsumidora(undefined, 'admin/pedidos-aprobados', 'admin'), '/admin/pedidos-aprobados');
  assert.equal(rutaVistaConsumidora(undefined, 'public/render/home'), '/public/render/home');
});
