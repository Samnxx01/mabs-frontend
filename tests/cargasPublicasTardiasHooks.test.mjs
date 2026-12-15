// Inicio y detalle de producto: una respuesta atrasada no reemplaza lo que se está viendo. React real, sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, diferida, montar } from './helpers/montarConReact.mjs';

const nada = () => {};

function cola() {
  const pendientes = [];
  return { pendientes, pedir: (id) => { const d = diferida(); pendientes.push({ id, ...d }); return d.promise; } };
}

async function inicio() {
  const red = cola();
  let avisar;
  const { useHome } = cargar('src/app/hooks/home/useHome.ts', {
    'react-router-dom': { useNavigate: () => nada },
    '@/app/config/homeCatalogo.ts': { PRODUCTS_PER_PAGE: 4 },
    'react-toastify': { toast: { error: nada, success: nada, info: nada } },
    '@/app/providers/CartProvider': { useCart: () => ({ addToCart: nada }) },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: (_, accion) => { avisar = accion; } },
    '@/app/services/productosService': {
      default: { listarCategorias: async () => [], listarParaHome: red.pedir },
      getCategoriaId: (c) => c.id,
    },
    '@/app/utils/productColorUtils': { esErrorProductoRequiereColor: () => false },
  });
  const h = await montar(useHome, {});
  return { h, red, avisar: () => h.actuar(() => avisar()) };
}
const responder = (h, pendiente, id) => h.actuar(() => pendiente.resolve([{ id }]));
const ids = (h) => h.actual.productos.map((p) => p.id);

test('inicio: la categoría abandonada que responde tarde no reemplaza a la elegida', async () => {
  const { h, red } = await inicio();
  await h.actuar(() => h.actual.handleSelectCategoria('a'));
  await h.actuar(() => h.actual.handleSelectCategoria('b'));
  await responder(h, red.pendientes[2], 'de-b');
  await responder(h, red.pendientes[1], 'de-a');
  assert.deepEqual(ids(h), ['de-b']);
  assert.equal(h.actual.loadingProductos, false);
  await h.desmontar();
});

test('inicio: una recarga en vivo que falla no deja el indicador encendido ni descarta la carga visible', async () => {
  const { h, red, avisar } = await inicio();
  await avisar();
  await h.actuar(() => red.pendientes[1].reject(new Error('x')));
  await responder(h, red.pendientes[0], 'inicial');
  assert.deepEqual(ids(h), ['inicial']);
  assert.equal(h.actual.loadingProductos, false);
  await h.desmontar();
});

async function detalle() {
  const red = cola();
  const router = { id: 'a' };
  const avisos = [];
  let avisar;
  const navigate = (destino) => avisos.push(['navigate', destino]);
  const { useDetalleProducto } = cargar('src/app/hooks/productos/publico/useDetalleProducto.ts', {
    'react-router-dom': { useParams: () => ({ id: router.id }), useNavigate: () => navigate },
    'react-toastify': { toast: { error: (m) => avisos.push(['error', m]), success: nada } },
    '@/app/providers/CartProvider': { useCart: () => ({ addToCart: nada }) },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: (_, accion) => { avisar = accion; } },
    '@/app/services/productosService': { default: { obtenerProductoPublico: red.pedir }, mapProducto: (p) => p, getProductoDescripcionCompleta: () => '' },
    '@/app/services/productoPublicoDetalle': { PLACEHOLDER: 'x', imagenesProducto: () => [] },
  });
  const h = await montar(useDetalleProducto, {});
  const ir = async (id) => { router.id = id; await h.actualizar({ paso: id }); };
  return { h, red, avisos, ir, avisar: () => h.actuar(() => avisar()) };
}

test('detalle: la respuesta o el error de un producto abandonado no tocan el actual', async () => {
  for (const fallo of [false, true]) {
    const { h, red, avisos, ir } = await detalle();
    await ir('b');
    await h.actuar(() => red.pendientes[1].resolve({ _id: 'b' }));
    await h.actuar(() => (fallo ? red.pendientes[0].reject(new Error('x')) : red.pendientes[0].resolve({ _id: 'a' })));
    assert.equal(h.actual.producto._id, 'b');
    assert.equal(h.actual.loading, false);
    assert.deepEqual(avisos, []);
    await h.desmontar();
  }
});

test('detalle: una recarga en vivo del producto anterior no reemplaza al actual', async () => {
  const { h, red, ir, avisar } = await detalle();
  await h.actuar(() => red.pendientes[0].resolve({ _id: 'a' }));
  await avisar();
  await ir('b');
  await h.actuar(() => red.pendientes[2].resolve({ _id: 'b' }));
  await h.actuar(() => red.pendientes[1].resolve({ _id: 'a' }));
  assert.equal(h.actual.producto._id, 'b');
  await h.desmontar();
});
