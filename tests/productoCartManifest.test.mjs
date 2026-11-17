import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('el detalle declara ambos POST del carrito delegados al provider y la consulta del producto', () => {
  const manifest = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8'));
  const endpoints = manifest.componentes.DetalleProducto;
  assert.deepEqual(endpoints, [
    { method: 'POST', path: '/api/carrito/:id/items' },
    { method: 'POST', path: '/api/carrito/items' },
    { method: 'GET', path: '/api/productos/detalle/:id' },
  ]);
  assert.equal(endpoints.some((item) => /admin|membresia|DELETE|PUT/.test(`${item.method} ${item.path}`)), false);
});

test('el contrato usa el servicio real para mantenerse sincronizado sin duplicar las URLs del carrito', () => {
  const page = readFileSync('src/app/presentation/pages/producto/DetalleProducto.tsx', 'utf8');
  assert.ok(page.includes('agregarAlCarrito: carritoService.agregarItem'));
  assert.equal(page.includes('/api/carrito/'), false);
});
