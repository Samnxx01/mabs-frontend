// El snapshot se tomó del componente anterior a la distribución. Los escenarios comparan árboles,
// solicitudes y efectos externos, sin exigir que React conserve índices internos de hooks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarCatalogo, montarCatalogo } from './helpers/catalogoPublicoHarness.mjs';

const Anterior = await cargarCatalogo(readFileSync('tests/fixtures/ProductosPublicoAnterior.txt', 'utf8'));
const Actual = await cargarCatalogo(readFileSync('src/app/presentation/pages/productos/Productos.tsx', 'utf8'));
const padre = 'a'.repeat(24), hija = 'b'.repeat(24), hermana = 'c'.repeat(24);
const categorias = [
  { _id: padre, nombre: 'Cuidado', nivel: 1, estado: true },
  { _id: hija, nombre: 'Rostro', nivel: 2, padre, estado: true },
  { _id: hermana, nombre: 'Cabello', nivel: 2, padre, estado: true },
  { _id: 'd'.repeat(24), nombre: 'Oculta', nivel: 1, estado: false },
];
const productos = Array.from({ length: 15 }, (_, index) => ({
  _id: `producto-${index}`, nombre: `Água micelar ${String(index + 1).padStart(2, '0')}`,
  descripcionCorta: 'Hidratación de la piel', precio: 1000 + index * 10,
  precioFinal: 1100 + index * 11, precioOriginalFinal: 1200 + index * 11,
  precioDetalle: { descuentoMonto: 100, porcentajeDescuento: 5 },
  imagenes: [`/media/${index}.jpg`], estadoProducto: true, categoria: padre,
  subcategoria: { _id: hija, nombre: 'Rostro' },
}));

function red(url) {
  const parsed = new URL(url, 'http://prueba');
  if (parsed.pathname === '/api/productos/categorias') return { data: categorias };
  assert.equal(parsed.pathname, '/api/productos/catalogo');
  const id = parsed.searchParams.get('categoria');
  // El servidor devuelve para la categoría padre también lo de sus subcategorías.
  const data = !id ? productos : id === padre ? productos.slice(0, 4) : id === hija ? productos.slice(1, 3) : productos.slice(3, 4);
  return { data };
}

// El componente anterior pedía el catálogo dos veces al abrir sin categoría (antes y después de las categorías).
// Es la única diferencia admitida: se quita esa segunda petición de su traza y el resto debe coincidir.
function sinConsultaRepetida(valor) {
  if (Array.isArray(valor)) return valor.map(sinConsultaRepetida);
  const inicial = valor.llamadas.findIndex((c) => c.args[0] === '/api/productos/catalogo');
  const repetida = valor.llamadas.findIndex((c, i) => i > inicial && c.args[0] === '/api/productos/catalogo');
  assert.ok(inicial >= 0 && repetida > inicial, 'se esperaba la consulta repetida del componente anterior');
  return { ...valor, llamadas: valor.llamadas.filter((_, i) => i !== repetida) };
}

async function equivalentes(escenario) {
  const ejecutar = async (Componente) => {
    const m = montarCatalogo(Componente, { red });
    try { return await escenario(m); } finally { m.desmontar(); }
  };
  assert.deepEqual(await ejecutar(Actual), sinConsultaRepetida(await ejecutar(Anterior)));
}

test('distribuir conserva carga inicial, precios finales, tarjetas y paginación de doce', async () => {
  await equivalentes(async (m) => {
    await m.asentar();
    assert.equal(m.cards().length, 12);
    assert.equal(m.cards()[0].props.product.price, productos[0].precioFinal);
    const inicial = m.snapshot();
    m.pagina(2).onClick();
    await m.asentar();
    assert.equal(m.cards().length, 3);
    assert.equal(m.cards()[0].props.product.id, 'producto-12');
    return [inicial, m.snapshot()];
  });
});

test('distribuir conserva búsqueda con tildes, orden, URL y reinicio de página', async () => {
  await equivalentes(async (m) => {
    await m.asentar();
    m.pagina(2).onClick(); await m.asentar();
    m.uno('Input', (p) => p.id === 'buscar-productos').onChange({ target: { value: 'agua HIDRATACION' } });
    await m.asentar();
    assert.equal(m.cards().length, 12);
    m.uno('Select').onValueChange('price-desc'); await m.asentar();
    assert.equal(m.cards()[0].props.product.id, 'producto-14');
    const buscado = m.snapshot();
    m.uno('Input', (p) => p.id === 'buscar-productos').onChange({ target: { value: 'inexistente' } });
    await m.asentar();
    assert.equal(m.cards().length, 0);
    return [buscado, m.snapshot()];
  });
});

test('la categoría padre muestra lo mismo que antes pidiendo una sola vez', async () => {
  const ejecutar = async (Componente) => {
    const m = montarCatalogo(Componente, { red });
    try {
      await m.asentar();
      const previas = m.llamadas.length;
      const badge = m.buscar((n) => n.type === 'Badge' && n.props.children === 'cuidado')[0];
      assert.ok(badge); badge.props.onClick(); await m.asentar();
      return {
        visibles: m.cards().map((n) => n.props.product.id),
        pedidas: m.llamadas.slice(previas).map((c) => c.args[0]),
      };
    } finally { m.desmontar(); }
  };
  const url = (id) => `/api/productos/catalogo?categoria=${id}`;
  const visibles = ['producto-0', 'producto-1', 'producto-2', 'producto-3'];
  assert.deepEqual(await ejecutar(Anterior), { visibles, pedidas: [url(padre), url(hija), url(hermana)] });
  assert.deepEqual(await ejecutar(Actual), { visibles, pedidas: [url(padre)] });
});

test('distribuir conserva agregado al carrito y navegación por color requerido', async () => {
  await equivalentes(async (m) => {
    await m.asentar();
    await m.cards()[0].props.onAddToCart(); await m.asentar();
    const agregado = m.snapshot();
    m.servicio.cartError = 'Este producto tiene varios colores. Abre la ficha y elige el tono antes de agregarlo.';
    await m.cards()[0].props.onAddToCart(); await m.asentar();
    assert.ok(m.acciones.some(([tipo]) => tipo === 'cart'));
    assert.ok(m.acciones.some(([tipo, destino]) => tipo === 'navigate' && destino === '/producto/producto-0'));
    return [agregado, m.snapshot()];
  });
});

test('distribuir conserva recarga actual y vaciado ante error, sin introducir nuevas reglas', async () => {
  await equivalentes(async (m) => {
    await m.asentar();
    m.pagina(2).onClick(); await m.asentar();
    m.servicio.realtime(); await m.asentar();
    assert.equal(m.cards().length, 12);
    const recargado = m.snapshot();
    m.servicio.red = (url) => {
      if (url.startsWith('/api/productos/catalogo')) throw new Error('No disponible');
      return red(url);
    };
    m.servicio.realtime(); await m.asentar();
    assert.equal(m.cards().length, 0);
    return [recargado, m.snapshot()];
  });
});

test('una respuesta de la categoría anterior que llega tarde no reemplaza a la elegida', async () => {
  const ejecutar = async (Componente) => {
    const pendientes = [];
    const m = montarCatalogo(Componente, {
      query: `categoria=${hija}`,
      red: (url) => url === '/api/productos/categorias'
        ? { data: categorias }
        : new Promise((resolve) => pendientes.push({ url, resolve })),
    });
    try {
      await m.asentar();
      const iniciales = pendientes.length;
      m.servicio.query = `categoria=${hermana}`;
      await m.actualizar({});
      for (const solicitud of pendientes.filter((r) => r.url.includes(hermana))) solicitud.resolve({ data: [productos[3]] });
      await m.asentar();
      for (const solicitud of pendientes.filter((r) => r.url.includes(hija))) solicitud.resolve({ data: [productos[1]] });
      await m.asentar();
      return { iniciales, visibles: m.cards().map((n) => n.props.product.id) };
    } finally { m.desmontar(); }
  };
  // El anterior mostraba los productos de la categoría abandonada y pedía dos veces la inicial.
  assert.deepEqual(await ejecutar(Anterior), { iniciales: 2, visibles: ['producto-1'] });
  assert.deepEqual(await ejecutar(Actual), { iniciales: 1, visibles: ['producto-3'] });
});
