import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function recorder() {
  const source = readFileSync('src/app/services/grabadoraEndpoints.ts', 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const context = vm.createContext({ exports: {}, window: { location: { pathname: '/pagina-padre' } } });
  vm.runInContext(compiled, context);
  return context.exports;
}

test('registra el consumo en la ruta configurada del componente, no en el pathname padre', () => {
  const api = recorder();
  api.registrarConsumidor('CrearRuta', '/config/rutas/crear');
  api.grabarConsumo('POST', '/api/seguridad/rutas/permisos');
  assert.equal(api.obtenerGrabados('/pagina-padre').length, 0);
  assert.equal(api.obtenerGrabados('/config/rutas/crear')[0].method, 'POST');
});

test('cerrar una acción restaura el consumidor anterior y soporta desmontaje fuera de orden', () => {
  const api = recorder();
  const cerrarPadre = api.registrarConsumidor('GestionRutas', '/rutas');
  const cerrarEditar = api.registrarConsumidor('EditarRuta', '/rutas/editar');
  assert.equal(api.getComponenteActual(), 'EditarRuta');
  cerrarEditar();
  assert.equal(api.getComponenteActual(), 'GestionRutas');
  const cerrarEliminar = api.registrarConsumidor('EliminarRuta', '/rutas/eliminar');
  cerrarPadre();
  assert.equal(api.getComponenteActual(), 'EliminarRuta');
  cerrarEliminar(); cerrarEliminar();
  assert.equal(api.getComponenteActual(), null);
});

test('una petición iniciada en otra acción conserva su consumidor original', () => {
  const api = recorder();
  const cerrar = api.registrarConsumidor('EditarRuta', '/rutas/editar');
  const vistaPeticion = api.getVistaConsumidoraActual();
  cerrar(); api.registrarConsumidor('EliminarRuta', '/rutas/eliminar');
  api.grabarConsumo('PUT', '/api/seguridad/rutas/modificar/0123456789abcdef01234567', vistaPeticion);
  assert.equal(api.obtenerGrabados('/rutas/editar')[0].path, '/api/seguridad/rutas/modificar/:id');
  assert.equal(api.obtenerGrabados('/rutas/eliminar').length, 0);
});

test('cada acción de rutas registra solamente su propia API de escritura', () => {
  const manifest = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8')).componentes;
  const expected = { CrearRuta: 'POST', EditarRuta: 'PUT', EliminarRuta: 'DELETE' };
  for (const [component, method] of Object.entries(expected)) {
    const writes = manifest[component].filter((item) => item.method !== 'GET');
    assert.equal(writes.length, 1, `${component}: una sola API de escritura`);
    assert.equal(writes[0].method, method);
  }
  assert.equal(manifest.RutaDatosForm, undefined, 'los campos compartidos no son una página');
});

test('el boton de editar abre el componente independiente y no actualiza desde el formulario antiguo', () => {
  const parent = readFileSync('src/app/presentation/pages/admin/GestionRutas.tsx', 'utf8');
  assert.ok(parent.includes('<EditarRutaModal ruta={editingRoute}'));
  assert.ok(parent.includes('isModalOpen && !editingRoute && <CrearRutaModal'));
  assert.equal(parent.includes('const handleSubmitRoute ='), false);
  assert.equal(parent.includes('await getRouteById('), false, 'el padre no solicita el detalle con su propia identidad');
  const modal = readFileSync('src/app/presentation/pages/admin/components/EditarRutaModal.tsx', 'utf8');
  // La sincronización vive en un servicio (el modal no llama HTTP): se comprueban ambos lados para no perder la garantía.
  const hookModal = readFileSync('src/app/presentation/pages/admin/components/hooks/usePrepararAccionRuta.ts', 'utf8');
  assert.ok(hookModal.includes('await prepararAccionRuta(vista, componente)'), 'el modal espera la preparación');
  const preparacion = readFileSync('src/app/services/prepararAccionRutaService.ts', 'utf8');
  assert.ok(preparacion.includes('await vinculacionesAutomaticasService.sincronizarVista(vista, endpoints)'));
  assert.ok(modal.includes("estado === 'listo' && vista"), 'el editor espera a la sincronizacion');
  assert.ok(modal.includes('componente={componente} ruta={vista}'));
  assert.ok(modal.includes('componente="EditarRuta"'));
  for (const name of ['CrearRuta', 'EditarRuta']) {
    assert.ok(readFileSync(`src/app/presentation/pages/admin/${name}.tsx`, 'utf8').includes('<RutaDatosForm'));
  }
});
