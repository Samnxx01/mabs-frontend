// Comportamiento de las pantallas de ajustes, comprobante de entrada y conciliación: qué piden, qué escriben en el
// formulario y qué avisan. Se escribió contra los componentes ANTES de mover su lógica a hooks, para exigir el mismo
// resultado después. Red y React simulados (tests/helpers/montarComponente.mjs); datos ficticios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarComponente, montar } from './helpers/montarComponente.mjs';

const DIR = 'src/app/presentation/pages/admin/components';
const Ajustes = await cargarComponente(`${DIR}/InventarioAjustesTab.tsx`);
const Comprobante = await cargarComponente(`${DIR}/InventarioComprobanteEntradaSelect.tsx`);
const Conciliacion = await cargarComponente(`${DIR}/InventarioConciliacionTab.tsx`);

const metodos = (m) => m.llamadas.map((l) => l.metodo);
const silenciar = (t) => { t.mock.method(console, 'error', () => {}); };

const FORM = { tipoAjusteCodigo: '', causal: '', sku: '', bodega: '', bodegaDestino: '', cantidad: 0, recepcionCompraId: '' };
const TIPOS = [{ codigo: 'SOBRANTE', direccion: 'POSITIVO' }, { codigo: 'MERMA', direccion: 'NEGATIVO' }];

/** Monta la pestaña con un formulario controlado, como lo hace la página. */
async function montarAjustes(inicial = {}, servicio = { listarTiposAjusteAdmin: async () => TIPOS }, extra = {}) {
  let form = { ...FORM, ...inicial };
  let m;
  const setAjusteForm = (v) => {
    const siguiente = typeof v === 'function' ? v(form) : v;
    if (siguiente === form) return;
    form = siguiente;
    queueMicrotask(() => { void m.actualizar({ ajusteForm: form }); });
  };
  const props = {
    ajusteForm: form, setAjusteForm, ajusteFiltro: '', setAjusteFiltro: () => {}, ajustes: [], saving: false,
    bodegas: [{ nombre: 'UNO' }, { nombre: 'DOS' }, { nombre: 'INACTIVA', estado: false }],
    solicitarAjuste: async () => {}, refreshAjustes: async () => {}, cambiarEstadoAjuste: async () => {},
    estadoBadge: () => 'default', ...extra,
  };
  m = montar(Ajustes, props, servicio);
  await m.asentar();
  return { m, form: () => form };
}

test('ajustes: sin tipo elegido pide los tipos una vez y no toca el formulario', async () => {
  const { m, form } = await montarAjustes();
  assert.deepEqual(metodos(m), ['listarTiposAjusteAdmin']);
  assert.deepEqual(form(), FORM);
});

test('ajustes: un tipo que ya no existe en el catalogo se limpia', async () => {
  const { form } = await montarAjustes({ tipoAjusteCodigo: 'BORRADO' });
  assert.equal(form().tipoAjusteCodigo, '');
});

test('ajustes: un tipo negativo fuerza la causal TRASLADO', async () => {
  const { form } = await montarAjustes({ tipoAjusteCodigo: 'MERMA' });
  assert.equal(form().causal, 'TRASLADO');
});

test('ajustes: elegir tipo reinicia comprobante, sku y bodega y pasa la direccion al selector', async () => {
  const { m, form } = await montarAjustes({ sku: 'X', bodega: 'UNO', bodegaDestino: 'DOS', recepcionCompraId: 'r1', causal: 'DANO' });
  m.uno('InventarioTipoAjusteSelect').onChange('SOBRANTE', 'POSITIVO');
  await m.asentar();
  await m.asentar();
  assert.deepEqual(
    [form().tipoAjusteCodigo, form().sku, form().bodega, form().recepcionCompraId, form().bodegaDestino, form().causal],
    ['SOBRANTE', '', '', '', '', 'DANO'],
  );
  assert.equal(m.uno('InventarioComprobanteEntradaSelect').tipoAjusteDireccion, 'POSITIVO');
});

test('ajustes: la seleccion del comprobante copia sku, bodega y costo; al quitarla se limpian', async () => {
  const { m, form } = await montarAjustes({ bodegaDestino: 'UNO' });
  m.uno('InventarioComprobanteEntradaSelect').onSelect({ recepcionId: 'r1', sku: 'SKU', bodega: 'UNO', costoUnitario: 7 });
  await m.asentar();
  assert.deepEqual(
    [form().recepcionCompraId, form().sku, form().bodega, form().bodegaDestino, form().costoUnitarioReferencia],
    ['r1', 'SKU', 'UNO', '', 7],
  );
  m.uno('InventarioComprobanteEntradaSelect').onSelect(null);
  await m.asentar();
  assert.deepEqual([form().recepcionCompraId, form().sku, form().costoUnitarioReferencia], ['', '', 0]);
});

test('ajustes: una causal distinta de TRASLADO borra la bodega destino', async () => {
  const { m, form } = await montarAjustes({ bodegaDestino: 'DOS' });
  const { onChange } = m.uno('InventarioCausalAjusteSelect');
  onChange('TRASLADO');
  await m.asentar();
  assert.equal(form().bodegaDestino, 'DOS');
  assert.equal(m.buscar((x) => x.type === 'InventarioCausalAjusteSelect').length, 0);
  onChange('DANO');
  await m.asentar();
  assert.deepEqual([form().causal, form().bodegaDestino], ['DANO', '']);
});

test('ajustes: fallo al resolver el tipo solo se registra en consola', async (t) => {
  silenciar(t);
  const { m, form } = await montarAjustes({ tipoAjusteCodigo: 'MERMA' }, { listarTiposAjusteAdmin: async () => { throw new Error('red'); } });
  assert.equal(form().tipoAjusteCodigo, 'MERMA');
  assert.equal(m.toasts.length, 0);
});

const COMPROBANTES = [{
  recepcionId: 'r1', numeroRecepcion: 'CE-1', bodega: 'UNO',
  items: [{ sku: 'A', disponibleKardex: 0, costoUnitario: 5, cantidadRecibida: 2 }, { sku: 'B', disponibleKardex: 3, costoUnitario: 9, cantidadRecibida: 3, bodega: ' DOS ' }],
}, { recepcionId: 'r2', numeroRecepcion: 'CE-2', bodegas: ['TRES'], items: [{ sku: 'C', disponibleKardex: 0 }] }];

function montarComprobante(props, servicio = { listarComprobantesEntradaAjustes: async () => COMPROBANTES }) {
  const elegidos = [];
  const m = montar(Comprobante, { recepcionCompraId: '', sku: '', bodega: '', onSelect: (v) => elegidos.push(v), ...props }, servicio);
  return { m, elegidos };
}

test('comprobante: sin direccion limpia la seleccion y no pide nada', async () => {
  const { m, elegidos } = montarComprobante({});
  await m.asentar();
  assert.deepEqual([metodos(m), elegidos], [[], [null]]);
});

test('comprobante: con direccion pide una vez y al elegir emite la primera linea', async () => {
  const { m, elegidos } = montarComprobante({ tipoAjusteDireccion: 'POSITIVO' });
  await m.asentar();
  assert.deepEqual(metodos(m), ['listarComprobantesEntradaAjustes']);
  m.buscar((x) => x.type === 'Select')[0].props.onValueChange('r1');
  assert.deepEqual(elegidos.at(-1), { recepcionId: 'r1', numeroRecepcion: 'CE-1', bodega: 'UNO', sku: 'A', costoUnitario: 5, cantidadRecibida: 2 });
});

test('comprobante: en negativo solo quedan lineas con disponible; cambiar sku emite su bodega recortada', async () => {
  const { m, elegidos } = montarComprobante({ tipoAjusteDireccion: 'NEGATIVO', recepcionCompraId: 'r1' });
  await m.asentar();
  const [selector, skus] = m.buscar((x) => x.type === 'Select').map((x) => x.props);
  selector.onValueChange('r2');
  assert.equal(elegidos.at(-1), null);
  skus.onValueChange('B');
  assert.deepEqual([elegidos.at(-1).sku, elegidos.at(-1).bodega, elegidos.at(-1).costoUnitario], ['B', 'DOS', 9]);
});

test('comprobante: fallo de carga avisa', async (t) => {
  silenciar(t);
  const { m } = montarComprobante({ tipoAjusteDireccion: 'POSITIVO' }, { listarComprobantesEntradaAjustes: async () => { throw Object.assign(new Error('[500] x'), { status: 500 }); } });
  await m.asentar();
  assert.deepEqual(metodos(m), ['listarComprobantesEntradaAjustes']);
});

const escribir = async (m, valor) => { m.uno('Input').onChange({ target: { value: valor } }); await m.asentar(); };
const consultar = async (m) => { m.uno('Input').onKeyDown({ key: 'Enter' }); await m.asentar(); };

test('conciliacion: sin id avisa y no llama', async () => {
  const m = montar(Conciliacion, {}, {});
  await consultar(m);
  assert.deepEqual([metodos(m), m.toasts[0].tipo], [[], 'error']);
});

test('conciliacion: consulta con el id recortado y avisa si no hay movimientos', async () => {
  const m = montar(Conciliacion, {}, { obtenerLedgerPorInvoice: async () => ({ movements: [] }) });
  await escribir(m, '  abc  ');
  await consultar(m);
  assert.deepEqual(m.llamadas.map((l) => [l.metodo, l.args]), [['obtenerLedgerPorInvoice', ['abc']]]);
  assert.deepEqual(m.toasts.map((x) => x.tipo), ['info']);
});

test('conciliacion: error del servidor sin el prefijo de status', async (t) => {
  silenciar(t);
  const m = montar(Conciliacion, {}, { obtenerLedgerPorInvoice: async () => { throw new Error('[400] invoiceId invalido.'); } });
  await escribir(m, 'abc');
  await consultar(m);
  assert.deepEqual(m.toasts, [{ tipo: 'error', mensaje: 'invoiceId invalido.' }]);
});
