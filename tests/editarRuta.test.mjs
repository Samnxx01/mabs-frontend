import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = (file) => ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const normalizers = await import(`data:text/javascript;base64,${Buffer.from(compile('src/app/utils/normalizeMongoId.ts')).toString('base64')}`);
const context = vm.createContext({ ...normalizers });
vm.runInContext(compile('src/app/presentation/pages/admin/editar-ruta/editarRutaForm.ts').replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ')
  + '\nglobalThis.api = { rutaAFormulario, cambiosRuta, validarRutaForm, esPadrePermitido };', context);
const { rutaAFormulario, cambiosRuta, validarRutaForm, esPadrePermitido } = context.api;
const id = (value) => value.repeat(24);
const tipos = ['Suite', 'Módulo', 'Formulario', 'Subformulario'].map((nombre, index) => ({ iud: id(String(index + 1)), nombre, codigo: nombre, order: index + 1, estado: true }));
const rutas = ['a', 'b', 'c', 'd'].map((key, index) => ({ iud: id(key), name: key, path: `/ruta/${key}`, component: index > 1 ? 'MembershipPayment' : '',
  tipoNodoId: tipos[index].iud, padreId: index ? id(['a', 'b', 'c'][index - 1]) : null,
  estadoRuta: true, accessType: [id('e')], allowedRoles: [{ _id: id('f') }] }));
const accesos = [{ iud: id('e'), accessType: 'PRIVATE', estadoAcces: true }];

test('editar un componente conserva permisos, jerarquia y el resto de la ruta', () => {
  const original = rutaAFormulario(rutas[3], tipos);
  const cambio = cambiosRuta({ ...original, component: 'DetalleProducto' }, original);
  assert.deepEqual(JSON.parse(JSON.stringify(cambio)), { component: 'DetalleProducto' });
  assert.equal(cambio.allowedRoles, undefined);
  assert.equal(cambio.padreId, undefined);
  assert.equal(cambio.accessType, undefined);
});

test('rechaza padre propio o descendiente y exige el nivel padre inmediato', () => {
  assert.equal(esPadrePermitido(rutas[3], id('d'), rutas), false);
  assert.equal(esPadrePermitido(rutas[3], id('a'), rutas), false);
  assert.equal(esPadrePermitido(rutas[2], id('d'), rutas), true);
  const form = rutaAFormulario(rutas[3], tipos);
  assert.equal(validarRutaForm(form, id('d'), rutas, tipos, accesos), null);
  assert.match(validarRutaForm({ ...form, padreId: id('a') }, id('d'), rutas, tipos, accesos), /padre/);
});

test('el cambio de orden de accesos no modifica permisos y quitar herencia es explicito', () => {
  const original = { ...rutaAFormulario(rutas[3], tipos), accessType: [id('e'), id('f')], heredaDeRuta: id('a') };
  assert.deepEqual(JSON.parse(JSON.stringify(cambiosRuta({ ...original, accessType: [id('f'), id('e')] }, original))), {});
  assert.deepEqual(JSON.parse(JSON.stringify(cambiosRuta({ ...original, heredaDeRuta: '' }, original))), { heredaDeRuta: null });
});

test('valida nombre, path, componente y tipos de acceso antes de actualizar', () => {
  const form = rutaAFormulario(rutas[3], tipos);
  for (const cambio of [{ name: '' }, { path: 'sin-slash' }, { path: '/ruta?x=1' }, { component: '' }, { accessType: [] }, { order: -1 }, { mostrarEnNavbarPublico: true, mostrarEnSidebar: true }]) {
    assert.equal(typeof validarRutaForm({ ...form, ...cambio }, id('d'), rutas, tipos, accesos), 'string');
  }
});

test('crear suite o modulo no exige herencia propia ni acceso de formulario', () => {
  const suite = { ...rutaAFormulario(rutas[0], tipos), accessType: [], heredaDeRuta: '' };
  assert.equal(validarRutaForm(suite, '', rutas, tipos, accesos), null);
  const modulo = { ...rutaAFormulario(rutas[1], tipos), accessType: [], heredaDeRuta: '' };
  assert.equal(validarRutaForm(modulo, '', rutas, tipos, accesos), null);
});

test('precarga el detalle poblado completo sin generar cambios ni perder valores falsos', () => {
  const guardada = { ...rutas[3], name: 'Detalle Producto', path: '/productos/detalle', component: 'DetalleProducto',
    tipoNodoId: { _id: tipos[3].iud, codigo: 'Subformulario' }, padreId: { _id: rutas[2].iud },
    heredaDeRuta: { _id: rutas[0].iud }, accessType: [{ _id: id('e'), accessType: 'PRIVATE' }],
    icon: 'Package', order: 7, estadoRuta: false, mostrarEnSidebar: true, mostrarEnNavbarPublico: false };
  const form = rutaAFormulario(guardada, tipos);
  for (const key of ['name', 'path', 'component', 'icon', 'order', 'estadoRuta', 'mostrarEnSidebar', 'mostrarEnNavbarPublico']) assert.equal(form[key], guardada[key]);
  assert.equal(form.tipoNodoId, tipos[3].iud);
  assert.equal(form.padreId, rutas[2].iud);
  assert.equal(form.heredaDeRuta, rutas[0].iud);
  assert.deepEqual([...form.accessType], [id('e')]);
  assert.deepEqual(JSON.parse(JSON.stringify(cambiosRuta(form, form))), {});
});

test('conserva navbar y sidebar habilitados cuando el acceso es HYBRID', () => {
  const catalogo = [...accesos, { iud: id('f'), accessType: 'PUBLIC', estadoAcces: true }];
  const form = { ...rutaAFormulario(rutas[3], tipos), accessType: [id('e'), id('f')], mostrarEnNavbarPublico: true, mostrarEnSidebar: true };
  assert.equal(validarRutaForm(form, id('d'), rutas, tipos, catalogo), null);
});

test('solo envia estadoRuta cuando se cambia la casilla Ruta activa', () => {
  const original = { ...rutaAFormulario(rutas[3], tipos), estadoRuta: false };
  assert.deepEqual(JSON.parse(JSON.stringify(cambiosRuta({ ...original, estadoRuta: true }, original))), { estadoRuta: true });
  assert.equal(cambiosRuta({ ...original, name: 'Otro nombre' }, original).estadoRuta, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(cambiosRuta({ ...original, estadoRuta: false }, { ...original, estadoRuta: true }))), { estadoRuta: false });
});

test('el editor registra sus catalogos y actualizacion sin APIs de crear o eliminar', () => {
  const manifest = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8'));
  const endpoints = manifest.componentes.EditarRuta;
  assert.ok(endpoints.some((item) => item.method === 'PUT' && item.path === '/api/seguridad/rutas/modificar/:id'));
  assert.ok(endpoints.some((item) => item.method === 'GET' && item.path === '/api/seguridad/rutas/tipos-nodo'));
  assert.ok(endpoints.some((item) => item.method === 'GET' && item.path === '/api/seguridad/rutas/listarTiposRutas/admin'));
  assert.ok(endpoints.every((item) => ['GET', 'PUT'].includes(item.method) && item.path.startsWith('/api/seguridad/rutas/')));
});
