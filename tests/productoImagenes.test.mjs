import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Ejecuta los mapeos reales con una API en otro origen, sin red ni base de datos.
const salida = await build({
  stdin: {
    contents: `export { imagenPrincipal } from './src/app/services/admin/gestionProductosDatosService';
      export { mapProducto } from './src/app/services/productos/productosMapeo';
      export { imagenesProducto } from './src/app/services/productoDetalleVista';`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
  define: { 'import.meta.env.VITE_API_BASE_URL': '"https://api.example.test/"' },
});
const { imagenPrincipal, mapProducto, imagenesProducto } = await import(
  `data:text/javascript;base64,${Buffer.from(salida.outputFiles[0].text).toString('base64')}`
);
const ruta = '/api/productos/ventas/media/pid2_imagen';
const url = `https://api.example.test${ruta}`;

test('una URL guardada en la relacion aparece en tabla, catalogo y ficha', () => {
  const producto = { productoVentaRelacion: { imagenes: [ruta], media: [] } };
  assert.equal(imagenPrincipal(producto), url);
  assert.equal(mapProducto(producto).image, url);
  assert.deepEqual(imagenesProducto(producto), [url]);
});

test('media activa tiene prioridad sobre URLs anteriores e ignora videos', () => {
  const producto = {
    imagenes: ['https://example.test/anterior.jpg'],
    productoVentaRelacion: { media: [
      { tipo: 'video', url: '/api/video' },
      { tipo: 'image', url: ruta },
    ] },
  };
  assert.equal(imagenPrincipal(producto), url);
  assert.equal(mapProducto(producto).image, url);
});

test('normaliza rutas del producto de origen y conserva URLs externas', () => {
  assert.equal(imagenPrincipal({}, { imagenes: [ruta] }), url);
  assert.equal(mapProducto({ imagenes: ['https://example.test/foto.jpg'] }).image,
    'https://example.test/foto.jpg');
});
