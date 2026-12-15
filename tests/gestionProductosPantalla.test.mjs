// Comportamiento de la pantalla Gestión de Productos y de sus diálogos de imagen y alcance. Escrito contra el código
// ANTES de mover su lógica a hooks. Hooks y services reales; red, sockets y componentes visuales simulados.
// Con MABS_SNAPSHOT=<archivo> vuelca el árbol y las peticiones de cada paso para comparar antes y después.
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { montar } from './helpers/montarComponente.mjs';
import { cargarPantalla, prepararVentana, serializarArbol } from './helpers/montarConRed.mjs';

prepararVentana();
const raiz = 'src/app/presentation/pages/admin';
const Pantalla = await cargarPantalla(`${raiz}/GestionProductos.tsx`, { componentesReales: [
  `${raiz}/productos/GestionProductosListado.tsx`,
  `${raiz}/productos/GestionProductoDialogo.tsx`,
  `${raiz}/productos/GestionProductosCatalogosDialogos.tsx`,
] });
const ImagenCategoria = await cargarPantalla(`${raiz}/components/CategoriaImagenModal.tsx`);
const ImagenProducto = await cargarPantalla(`${raiz}/components/ProductoImagenCardModal.tsx`);
const Alcance = await cargarPantalla(`${raiz}/components/reglas-contables/AlcanceReglasProductosModal.tsx`);

const venta = (id, extra = {}) => ({
  _id: id, nombre: `PRODUCTO ${id}`, sku: `SKU-${id}`, precio: 1000, moneda: 'COP', tipo: 'FISICO', estadoProducto: true,
  estadoCatalogo: 'ACTIVO', categoria: { _id: 'c1', nombre: 'ROPA' }, productoVentaRelacionId: `r-${id}`,
  productoVentaRelacion: { _id: `r-${id}`, precio: 1000, manejaVentas: true, productoOrigenId: id, afectaInventario: true }, ...extra,
});
const categorias = [
  { _id: 'c2', nombre: 'ZAPATOS', nivel: 1, estado: true, padre: null },
  { _id: 'c1', nombre: 'ROPA', nivel: 1, estado: true, padre: null, imagenCard: { diametroMovil: 150, diametroEscritorio: 200 } },
  { _id: 's1', nombre: 'CAMISETAS', nivel: 2, estado: true, padre: { _id: 'c1', nombre: 'ROPA' }, imagenCard: { alto: 1 } },
];
const reglasVenta = [{ _id: 'rv1', codigo: 'DESC', nombre: 'Descuento', tipo: 'PCT', estado: true }];

function red(url, opciones) {
  const ruta = url.split('?')[0];
  if (ruta === '/api/productos/admin/ventas/listar') return { data: [venta('p1', { imagenCard: { altoMovil: 200, altoEscritorio: 300 } }), venta('p2', { categoria: { _id: 'c2', nombre: 'ZAPATOS' } })] };
  if (ruta === '/api/productos/listar') return { data: [venta('p1'), venta('p2')] };
  if (ruta === '/api/productos/categorias') return { data: categorias };
  if (ruta === '/api/productos/tipos') return { data: [{ _id: 't1', codigo: 'FISICO', nombre: 'Físico', estado: true, afectaInventario: true }] };
  if (/stock/.test(ruta)) return { data: [{ sku: 'sku-p1', cantidadDisponible: 4 }] };
  if (/monedas|moneda/.test(ruta)) return { data: [{ _id: 'm1', monedas: 'COP', estadoMoneda: true }, { _id: 'm2', monedas: 'USD', estadoMoneda: true }] };
  if (/reglas-?venta/i.test(ruta)) return { data: /tipos/.test(ruta) ? [{ codigo: 'PCT', nombre: 'Porcentaje', comportamiento: 'DESCUENTO_PORCENTAJE', estado: true }] : reglasVenta };
  if (ruta === '/api/productos/admin/catalogo-config/limites') return { data: { imagenesMaxPorProducto: 3, nombreMax: 50 } };
  if (ruta === '/api/productos/catalogo-config/imagen-card') return { data: { altoMovil: 280, altoEscritorio: 360, anchoMovil: 100, anchoEscritorio: 100, ajuste: 'cover' } };
  if (ruta === '/api/productos/catalogo-config/imagen-categorias') return { data: { categoria: { diametroMovil: 160, diametroEscritorio: 220 }, subcategoria: { diametroMovil: 140, diametroEscritorio: 180 } } };
  if (ruta === '/api/productos/admin/catalogo-config/imagen-card' || ruta === '/api/productos/admin/catalogo-config/imagen-categorias') return { data: opciones.body.imagenCard ?? opciones.body.imagen };
  if (/config\/productos$/.test(ruta)) return { data: {} };
  if (/ambitos/.test(ruta)) return { data: [{ codigo: 'venta', nombre: 'Venta' }, { codigo: 'COMPRA', nombre: 'Compra' }] };
  if (/inventario\/config$/.test(ruta)) return { data: { productos: { ambitosReglaContable: ['COMPRA'] } } };
  return { data: [] };
}

const peticiones = (m) => m.llamadas.map((l) => `${l.args[1]?.method || 'GET'} ${String(l.args[0]).replace(/_=\d+/, '_=N')}${l.args[1]?.body ? ' ' + JSON.stringify(l.args[1].body) : ''}`);
// Los diálogos cargados bajo demanda se comprueban aparte: no entran en la comparación del árbol.
const DIALOGOS = ['ReglasVentasModal', 'ConfigCatalogoProductosModal', 'VentaWompiSecuenciaModal', 'AlcanceReglasProductosModal', 'ReglasContablesModal'];
const esDialogo = (n) => DIALOGOS.includes(n.type) || n.type === 'Suspense' || typeof n.type === 'function';
const instantaneas = {};
const foto = (nombre, m) => { instantaneas[nombre] = { arbol: serializarArbol(m.buscar(() => true)[0], esDialogo), peticiones: peticiones(m).sort(), toasts: [...m.toasts] }; };
test.after(() => { if (process.env.MABS_SNAPSHOT) writeFileSync(process.env.MABS_SNAPSHOT, JSON.stringify(instantaneas, null, 1)); });

const nuevaPantalla = async () => { const m = montar(Pantalla, {}, { red }); await m.asentar(); return m; };
const opciones = (m, filtro) => m.buscar((n) => n.type === 'select' && filtro(n.props))[0];
const hijosOption = (select) => [select.props.children].flat(3).filter((o) => o?.type === 'option').map((o) => o.props.value);

test('carga inicial: peticiones en paralelo y sin las de los diálogos cerrados', async () => {
  const m = await nuevaPantalla();
  const hechas = peticiones(m);
  assert.ok(hechas.includes('GET /api/productos/admin/ventas/listar'));
  assert.ok(hechas.includes('GET /api/productos/listar'));
  assert.ok(!hechas.some((p) => p.includes('billing')), 'pide secuencias sin abrir el diálogo');
  foto('inicial', m);
});

test('filtro de categorías: solo padres ordenados; seleccionar todo marca el filtrado', async () => {
  const m = await nuevaPantalla();
  const filtro = opciones(m, (p) => p['aria-label'] === 'Filtrar por categoría');
  assert.deepEqual(hijosOption(filtro), ['', 'c1', 'c2']);
  const todos = () => m.uno('input', (p) => String(p['aria-label']).startsWith('Seleccionar los'));
  assert.equal(todos().checked, false);
  todos().onChange({ target: { checked: true } });
  await m.asentar();
  assert.equal(todos().checked, true);
  assert.match(m.texto(), /2 producto\(s\) seleccionado\(s\)/);
  foto('seleccion', m);
  todos().onChange({ target: { checked: false } });
  await m.asentar();
  assert.equal(todos().checked, false);
});

test('tamaño de imagen de producto: objetivo, totales y aplicación local', async () => {
  const m = await nuevaPantalla();
  m.buscar((n) => n.type === 'Button' && String(n.props.title).startsWith('Tamaño de imagen'))[0].props.onClick();
  await m.asentar();
  const modal = () => m.uno('ProductoImagenCardModal');
  assert.deepEqual(modal().target, { relacionId: 'r-p1', nombre: 'PRODUCTO p1', imagenCard: { altoMovil: 200, altoEscritorio: 300 } });
  assert.deepEqual([modal().totalProductos, modal().productosPersonalizados], [2, 1]);
  modal().onSaved('producto', 'r-p2', { altoMovil: 150, altoEscritorio: 200 });
  await m.asentar();
  assert.equal(modal().productosPersonalizados, 2);
  foto('imagenProducto', m);
  modal().onSaved('todos', 'r-p2', null);
  await m.asentar();
  assert.equal(modal().productosPersonalizados, 0);
  modal().onClose();
  await m.asentar();
  assert.equal(modal().target, null);
});

test('tamaño de imagen de categorías: descarta el formato antiguo y aplica por entidad', async () => {
  const m = await nuevaPantalla();
  const boton = (titulo) => m.buscar((n) => n.props.title === titulo)[0].props;
  const modal = () => m.uno('CategoriaImagenModal');
  boton('Tamaño de la imagen de la subcategoría').onClick();
  await m.asentar();
  assert.deepEqual(modal().target, { entidad: 'subcategoria', itemId: 's1', nombre: 'CAMISETAS', imagenCard: null });
  assert.deepEqual([modal().totalItems, modal().itemsPersonalizados], [1, 0]);
  modal().onSaved('subcategoria', 'item', 's1', { diametroMovil: 100, diametroEscritorio: 120 });
  await m.asentar();
  assert.equal(modal().itemsPersonalizados, 1);
  modal().onSaved('categoria', 'todos', 'c1', null);
  modal().onClose();
  await m.asentar();
  assert.deepEqual([modal().target, modal().totalItems, modal().itemsPersonalizados], [null, 2, 0]);
  foto('imagenCategoria', m);
});

test('formulario: categoría reinicia subcategoría, moneda y valor de regla de venta', async () => {
  const m = await nuevaPantalla();
  const agregar = m.buscar((n) => n.type === 'GovernedButton' && JSON.stringify(serializarArbol(n.props.children)).includes('Agregar Producto'))[0];
  agregar.props.onClick();
  await m.asentar();
  const campo = (id) => m.uno('select', (p) => p.id === id);
  campo('categoria').onChange({ target: { value: 'c1' } });
  await m.asentar();
  campo('subcategoria').onChange({ target: { value: 's1' } });
  await m.asentar();
  assert.deepEqual([campo('categoria').value, campo('subcategoria').value], ['c1', 's1']);
  campo('categoria').onChange({ target: { value: 'c2' } });
  await m.asentar();
  assert.deepEqual([campo('categoria').value, campo('subcategoria').value], ['c2', '']);
  campo('moneda').onChange({ target: { value: 'm2' } });
  await m.asentar();
  assert.equal(campo('moneda').value, 'm2');
  m.uno('Input', (p) => p.id === 'precio').onChange({ target: { value: '2000' } });
  await m.asentar();
  const casilla = () => m.buscar((n) => n.type === 'input' && n.props.type === 'checkbox' && n.props.className === 'mt-1')[0].props;
  casilla().onChange({ target: { checked: true } });
  await m.asentar();
  m.uno('Input', (p) => p.id === 'regla-venta-valor-DESC').onChange({ target: { value: '10' } });
  await m.asentar();
  assert.match(m.texto(), /Descuento: \$200 → precio final \$1\.800/);
  m.uno('Input', (p) => p.id === 'imagenProducto').onChange({ target: { value: 'https://img.ficticia.test/a.png' } });
  await m.asentar();
  assert.equal(m.uno('Input', (p) => p.id === 'imagenProducto').value, 'https://img.ficticia.test/a.png');
  foto('formulario', m);
});

test('diálogos de categorías y tipos: padre existente, borradores de subcategoría y cancelar edición', async () => {
  const m = await nuevaPantalla();
  const crear = m.buscar((n) => n.type === 'GovernedButton' && n.props.children === 'Crear Categoría Padre')[0];
  crear.props.onClick();
  await m.asentar();
  m.boton('Agregar').onClick();
  await m.asentar();
  const nombre = () => m.uno('Input', (p) => p.placeholder === 'Nombre de subcategoría 1');
  nombre().onChange({ target: { value: 'nueva' } });
  await m.asentar();
  m.uno('Textarea', (p) => p.placeholder === 'Descripción opcional de la subcategoría').onChange({ target: { value: 'desc' } });
  await m.asentar();
  assert.equal(nombre().value, 'nueva');
  m.uno('Input', (p) => p.id === 'categoria-nombre').onChange({ target: { value: 'padre' } });
  await m.asentar();
  m.uno('select', (p) => p.id === 'categoria-padre-dinamica').onChange({ target: { value: 'c1' } });
  await m.asentar();
  assert.equal(m.buscar((n) => n.props.id === 'categoria-nombre').length, 0);
  foto('categorias', m);
  m.uno('Button', (p) => p['aria-label'] === 'Eliminar subcategoría 1').onClick();
  await m.asentar();
  assert.equal(m.buscar((n) => n.props.placeholder === 'Nombre de subcategoría 1').length, 0);
  m.uno('GovernedButton', (p) => p.id === 'btn-editar-tipo-producto-t1').onClick();
  await m.asentar();
  m.uno('Button', (p) => p.id === 'btn-cancelar-edicion-tipo-producto').onClick();
  await m.asentar();
  assert.equal(m.uno('Input', (p) => p.id === 'tipo-nombre').value, '');
  foto('tipos', m);
});

const dialogoImagenCard = async (target) => {
  const eventos = [];
  const m = montar(ImagenProducto, { target: null, onClose: () => eventos.push('close'), onSaved: (...a) => eventos.push(a), totalProductos: 2, productosPersonalizados: 1 }, { red });
  await m.asentar();
  await m.actualizar({ target });
  return { m, eventos };
};

test('diálogo de imagen de producto: guardar solo este, y "todos" pide confirmación', async () => {
  const { m, eventos } = await dialogoImagenCard({ relacionId: 'r-p1', nombre: 'P', imagenCard: { altoMovil: 200, altoEscritorio: 300 } });
  m.boton('Guardar').onClick();
  await m.asentar();
  assert.match(peticiones(m).at(-1), /^PUT \/api\/productos\/admin\/catalogo-config\/imagen-card .*"scope":"producto","relacionId":"r-p1"/);
  assert.equal(eventos[0][0], 'producto');
  assert.equal(eventos[1], 'close');
  const antes = m.llamadas.length;
  m.buscar((n) => n.type === 'input' && n.props.name === 'imagen-card-scope')[1].props.onChange();
  await m.asentar();
  m.boton('Guardar').onClick();
  await m.asentar();
  assert.equal(m.llamadas.length, antes, 'guardó sin confirmar');
  assert.match(m.texto(), /Se usará este tamaño en 2 productos/);
  foto('dialogoImagenCard', m);
  m.boton('Sí, aplicar a todos').onClick();
  await m.asentar();
  assert.ok(peticiones(m).some((p) => p.includes('"scope":"todos"')));
  assert.ok(m.toasts.some((t) => t.mensaje === 'Tamaño aplicado a todos los productos.'));
});

test('diálogo de imagen de producto: error del servidor se muestra y no cierra', async () => {
  const { m, eventos } = await dialogoImagenCard({ relacionId: 'r-p1', nombre: 'P', imagenCard: { altoMovil: 200, altoEscritorio: 300 } });
  m.servicio.red = (url) => { if (url.includes('/admin/')) throw new Error('fallo ficticio'); return red(url, {}); };
  m.boton('Usar tamaño global').onClick();
  await m.asentar();
  assert.deepEqual(m.toasts.at(-1), { tipo: 'error', mensaje: 'fallo ficticio' });
  assert.equal(eventos.length, 0);
});

test('diálogo de imagen de categorías: "completo" aplica a las dos entidades tras confirmar', async () => {
  const eventos = [];
  const m = montar(ImagenCategoria, { target: null, onClose: () => eventos.push('close'), onSaved: (...a) => eventos.push(a), totalItems: 2, itemsPersonalizados: 1 }, { red });
  await m.asentar();
  await m.actualizar({ target: { entidad: 'categoria', itemId: 'c1', nombre: 'ROPA', imagenCard: null } });
  m.buscar((n) => n.type === 'input' && n.props.name === 'imagen-categoria-scope')[2].props.onChange();
  await m.asentar();
  m.boton('Guardar').onClick();
  await m.asentar();
  assert.match(m.texto(), /Aplicar a categorías y subcategorías/);
  foto('dialogoImagenCategoria', m);
  m.boton('Sí, aplicar a todo').onClick();
  await m.asentar();
  await m.asentar();
  assert.equal(peticiones(m).filter((p) => p.startsWith('PUT')).length, 2);
  assert.deepEqual(eventos.filter(Array.isArray).map((e) => e[0]), ['categoria', 'subcategoria']);
});

test('diálogo de alcance: solo carga al abrir, guarda la selección y cierra', async () => {
  const eventos = [];
  const m = montar(Alcance, { open: false, onOpenChange: (v) => eventos.push(v), onSaved: (v) => eventos.push(v) }, { red });
  await m.asentar();
  assert.equal(m.llamadas.length, 0);
  await m.actualizar({ open: true });
  await m.asentar();
  assert.equal(m.llamadas.length, 2);
  const casillas = () => m.buscar((n) => n.type === 'Checkbox').map((n) => n.props);
  assert.equal(casillas().length, 2);
  casillas()[0].onCheckedChange(true);
  await m.asentar();
  foto('alcance', m);
  m.boton('Guardar alcance').onClick();
  await m.asentar();
  assert.ok(eventos.some((e) => Array.isArray(e) && e.includes('VENTA')));
  assert.equal(eventos.at(-1), false);
  assert.ok(m.toasts.some((t) => t.mensaje === 'Alcance de reglas de productos actualizado.'));
});

test('botones de la barra: cada uno abre su diálogo', async () => {
  const m = await nuevaPantalla();
  const casos = [['PRODUCT_ACTION_IDS', 'Alcance reglas'], ['', 'Secuencia ventas'], ['', 'Reglas Ventas'], ['', 'Reglas contables']];
  for (const [, texto] of casos) {
    m.buscar((n) => n.type === 'GovernedButton' && JSON.stringify(serializarArbol(n.props.children)).includes(texto))[0].props.onClick();
    await m.asentar();
  }
  m.uno('ConfigCatalogoProductosTrigger').onClick();
  await m.asentar();
  const abiertos = m.buscar((n) => n.props.open === true && typeof n.props.onOpenChange === 'function' && n.type !== 'Dialog');
  assert.equal(abiertos.length, 5);
});

test('caso de catálogo: crea el padre antes de sus subcategorías y conserva la relación', async () => {
  const creadas = [];
  const m = montar(Pantalla, {}, { red: (url, opciones) => {
    if (url === '/api/productos/categorias' && opciones.method === 'POST') {
      creadas.push(opciones.body);
      return { data: { ...opciones.body, _id: `nueva-${creadas.length}`, nivel: creadas.length === 1 ? 1 : 2, estado: true } };
    }
    return red(url, opciones);
  } });
  await m.asentar();
  m.buscar((n) => n.type === 'GovernedButton' && n.props.children === 'Crear Categoría Padre')[0].props.onClick();
  await m.asentar();
  m.uno('Input', (p) => p.id === 'categoria-nombre').onChange({ target: { value: 'Padre nuevo' } });
  await m.asentar();
  m.boton('Agregar').onClick();
  await m.asentar();
  m.uno('Input', (p) => p.placeholder === 'Nombre de subcategoría 1').onChange({ target: { value: '  Hija nueva  ' } });
  await m.asentar();
  m.boton('Crear Categoría Padre').onClick();
  await m.asentar();
  assert.deepEqual(creadas, [
    { nombre: 'Padre nuevo', descripcion: '', padre: null },
    { nombre: 'Hija nueva', descripcion: '', padre: 'nueva-1' },
  ]);
  assert.ok(m.toasts.some((t) => t.tipo === 'success' && t.mensaje.includes('1 subcategoría')));
  m.desmontar();
});

test('caso de edición: un formulario vacío no escribe ni cierra el diálogo', async () => {
  const m = await nuevaPantalla();
  m.buscar((n) => n.type === 'GovernedButton' && String(n.props.children).includes('Agregar Producto'))[0].props.onClick();
  await m.asentar();
  m.boton('Agregar Producto').onClick();
  await m.asentar();
  assert.equal(m.llamadas.filter((l) => l.args[1]?.method === 'POST').length, 0);
  assert.ok(m.toasts.some((t) => t.tipo === 'error'));
  assert.equal(m.uno('Input', (p) => p.id === 'precio').disabled, false);
  m.desmontar();
});
