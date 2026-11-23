// Servicios donde se centralizó lógica de los componentes (normalización de respuestas, 404 => lista vacía, filtros).
// Se prueban con respuestas de servidor SIMULADAS; ninguna petición sale a la red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const urls = () => llamadasSerializadas().map((c) => `${c.fn} ${c.a[1]?.method ?? 'GET'} ${c.a[0]}`);

test('roles TG: carga paralela, normaliza y guarda con POST/PUT', async () => {
  const s = await cargarServicio('src/app/services/rolesTenantService.ts');
  prepararRed({ rolesGlobales: [{ codigo: 'A' }], tenantSuperAdmins: [{ id: 'sa1' }] });
  const carga = await s.cargarRolesTg();
  assert.deepEqual(carga, { rolesGlobales: [{ codigo: 'A' }], tenantSuperAdmins: [{ id: 'sa1' }] });
  assert.deepEqual(urls(), ['apiFetch GET /api/seguridad/roles-globales', 'apiFetch GET /api/seguridad/roles-globales/padres-sa']);

  prepararRed({ rolesGlobales: 'no-es-lista' });
  assert.deepEqual(await s.cargarRolesTg(), { rolesGlobales: [], tenantSuperAdmins: [] });

  prepararRed({});
  await s.guardarRolTg(null, { codigo: 'X' });
  await s.guardarRolTg('a b', { codigo: 'X' });
  await s.eliminarRolTg('id/1');
  assert.deepEqual(urls(), [
    'apiFetch POST /api/seguridad/roles-globales',
    'apiFetch PUT /api/seguridad/roles-globales/a%20b',
    'apiFetch DELETE /api/seguridad/roles-globales/id%2F1',
  ]);
});

test('acciones de rol: lee catálogo/acciones y guarda la selección', async () => {
  const s = await cargarServicio('src/app/services/rolesTenantService.ts');
  prepararRed({ data: { catalogo: [{ method: 'GET' }], acciones: ['a1'] } });
  assert.deepEqual(await s.obtenerAccionesRol('rolesGlobales', 'r1'), { catalogo: [{ method: 'GET' }], acciones: ['a1'] });
  await s.guardarAccionesRol('roles', 'r1', ['a1', 'a2']);
  const llamadas = llamadasSerializadas();
  assert.equal(llamadas[0].a[0], '/api/seguridad/roles/rolesGlobales/r1/acciones');
  assert.equal(llamadas[1].a[0], '/api/seguridad/roles/roles/r1/acciones');
  assert.deepEqual(llamadas[1].a[1], { method: 'PUT', body: { acciones: ['a1', 'a2'] } });
});

test('roles corporativos y admin: listas defensivas y rutas', async () => {
  const s = await cargarServicio('src/app/services/rolesTenantService.ts');
  prepararRed({ data: [{ rol: 'A' }] });
  assert.deepEqual(await s.listarRolesCorporativos(), [{ rol: 'A' }]);
  prepararRed({ data: null });
  assert.deepEqual(await s.listarRolesCorporativos(), []);
  prepararRed({ roles: [{ nombreRol: 'X' }] });
  assert.deepEqual(await s.listarRolesAdmin(), [{ nombreRol: 'X' }]);
  assert.deepEqual(await s.listarRolesAdminConTimeout(), [{ nombreRol: 'X' }]);
  prepararRed({});
  await s.crearRolAdmin('DIOS');
  await s.reactivarRolAdmin('r1');
  await s.eliminarRolAdminDefinitivo('r1');
  await s.desactivarRolCorporativo('c1');
  assert.deepEqual(urls(), [
    'apiFetch POST /api/seguridad/roles/admin',
    'apiFetch PUT /api/seguridad/roles/admin/r1',
    'apiFetch DELETE /api/seguridad/roles/admin/eliminar/r1',
    'apiFetch DELETE /api/config/permisos/corporativo/desactivar/roles/tenant/corporativo/c1',
  ]);
});

test('dominios: filtra activos por defecto, 404 => lista vacía, otros errores se propagan', async () => {
  const s = await cargarServicio('src/app/services/dominiosService.ts');
  prepararRed({ data: [{ etiquetas: 'RUTAS' }] });
  assert.deepEqual(await s.listarDominios(), [{ etiquetas: 'RUTAS' }]);
  await s.listarDominios(true);
  assert.deepEqual(urls(), ['apiFetch GET /api/seguridad/listar/dominios?estadoDominio=true', 'apiFetch GET /api/seguridad/listar/dominios']);

  prepararRed(null, Object.assign(new Error('x'), { status: 404 }));
  assert.deepEqual(await s.listarDominios(), []);
  prepararRed(null, new Error('No se encontraron dominios'));
  assert.deepEqual(await s.listarDominios(), []);
  prepararRed(null, new Error('Fallo de servidor'));
  await assert.rejects(() => s.listarDominios(), /Fallo de servidor/);

  prepararRed({});
  await s.crearDominio({ etiquetas: 'E', proovedor: 'P', dominio: 'd.co' });
  await s.actualizarDominio('d1', { etiquetas: 'E', proovedor: 'P', bypassDominios: ['RUTAS'] });
  await s.sincronizarDominio('d1');
  await s.eliminarDominio('d1');
  const l = llamadasSerializadas();
  assert.deepEqual(l[0].a, ['/api/seguridad/dominio', { method: 'POST', body: { etiquetas: 'E', proovedor: 'P', dominio: 'd.co' } }]);
  assert.deepEqual(l[1].a, ['/api/seguridad/dominio/d1', { method: 'PATCH', body: { etiquetas: 'E', proovedor: 'P', bypassDominios: ['RUTAS'] } }]);
  assert.deepEqual(l[2].a, ['/api/seguridad/dominio/d1', { method: 'PUT' }]);
  assert.deepEqual(l[3].a, ['/api/seguridad/dominio/d1', { method: 'DELETE' }]);
});

test('tenantUsuariosService: opciones RegisUsu normalizadas, selects con respaldo y conteo de pendientes', async () => {
  const s = await cargarServicio('src/app/services/tenantUsuariosService.ts');
  prepararRed({
    data: {
      perfilesSuperAdmin: [
        { id: 'p1', label: 'Perfil 1', disponible: false, usuarioVinculado: 'u@x.co' },
        { id: 'p2' },
        { label: 'sin id' },
      ],
      roles: [{ id: 'r1', label: 'Rol 1' }, { id: '' }],
    },
  });
  const o = await s.obtenerOpcionesRegisUsu();
  assert.deepEqual(o.perfilesSuperAdmin, [
    { id: 'p1', label: 'Perfil 1', disponible: false, usuarioVinculado: 'u@x.co' },
    { id: 'p2', label: 'p2', disponible: true, usuarioVinculado: null },
  ]);
  assert.deepEqual(o.roles, [{ id: 'r1', label: 'Rol 1' }]);

  prepararRed({ msg: 'Creado OK' });
  assert.equal(await s.crearRegisUsuDirecto({ correo: 'a@b.co' }), 'Creado OK');
  prepararRed({});
  assert.equal(await s.crearRegisUsuDirecto({ correo: 'a@b.co' }), 'Usuario RegisUsu creado correctamente.');

  prepararRed({ data: { rolesMabs: [1], tiposTenant: 'no' } });
  assert.deepEqual(await s.getTenantGlobalSelectsLite(), { rolesMabs: [1], tiposTenant: [], nivelesGlobales: [], dominios: [] });
  prepararRed({ rolesMabs: [2] });
  assert.deepEqual((await s.getTenantGlobalSelectsLite()).rolesMabs, [2]);

  prepararRed({ usuarios: [{ permisosClientePendiente: true }, { permisosClientePendiente: false }, {}, { permisosClientePendiente: true }] });
  assert.equal(await s.contarUsuariosPermisosClientePendientes(), 2);
  prepararRed(null, new Error('caído'));
  assert.equal(await s.contarUsuariosPermisosClientePendientes(), 0);
  prepararRed({});
  await s.actualizarTenantGlobal('tg 1', { tipo_tenant: 't' });
  assert.deepEqual(llamadasSerializadas()[0].a, ['/api/config/global/actualizar/tenant/global/tg%201', { method: 'PUT', body: { tipo_tenant: 't' } }]);
});

test('perfil corporativo: catálogos con valores por defecto y resultado de alta', async () => {
  const s = await cargarServicio('src/app/services/perfilCorporativoService.ts');
  prepararRed({ representantes: [{ id: 1 }], sociedades: [{ id: 2 }], direcciones: [{ id: 3 }] });
  assert.deepEqual(await s.cargarCatalogosPerfilCorporativo(), {
    representantes: [{ id: 1 }], tiposSociedad: [{ id: 2 }], direcciones: [{ id: 3 }],
  });
  prepararRed({ sociedades: 'x' });
  assert.deepEqual(await s.cargarCatalogosPerfilCorporativo(), { representantes: [], tiposSociedad: [], direcciones: [] });
  prepararRed({ ok: true, msg: 'listo' });
  assert.deepEqual(await s.crearPerfilCorporativo({ razon: 'r' }), { ok: true, msg: 'listo' });
  prepararRed({ msg: 'falló' });
  assert.deepEqual(await s.crearPerfilCorporativo({}), { ok: false, msg: 'falló' });
});

test('botones de gobernanza: solo devuelve los de la ruta indicada', async () => {
  const s = await cargarServicio('src/app/services/gobernanzaBotonesService.ts');
  prepararRed({ botones: [{ rutaId: 'r1', buttonId: 'b1' }, { rutaId: 'r2', buttonId: 'b2' }, { rutaId: 'r1', buttonId: 'b3' }] });
  assert.deepEqual((await s.obtenerBotonesGobernanzaPorRuta('r1')).map((b) => b.buttonId), ['b1', 'b3']);
  prepararRed({});
  assert.deepEqual(await s.obtenerBotonesGobernanzaPorRuta('r1'), []);
  prepararRed({ data: { roles: [{ id: 'a' }], rolesGlobales: [] } });
  assert.deepEqual(await s.obtenerOpcionesRolesBotones(), { roles: [{ id: 'a' }], rolesGlobales: [] });
});

test('casos extraídos a mano: TRM externa, estado de pago de membresía y sincronización de jerarquía', async () => {
  const trm = await cargarServicio('src/app/services/admin/inventarioTrmConfiguracionTabService.ts');
  prepararRed({ status: 200, data: { valor: 4000 } });
  const r = await trm.getFuenteTrmExterna('https://api.simulada.test/trm');
  assert.equal(r.status, 200);
  let l = llamadasSerializadas()[0];
  assert.equal(l.fn, 'axiosClient.get');
  assert.equal(l.a[0], 'https://api.simulada.test/trm');
  assert.deepEqual(l.a[1], { validateStatus: '[fn]' });
  // validateStatus debe aceptar cualquier estado HTTP (el llamador valida)
  assert.equal(globalThis.__calls[0].a[1].validateStatus(500), true);

  const pago = await cargarServicio('src/app/services/membresia/membershipPaymentService.ts');
  prepararRed({ status: 200, data: { estado: 'APPROVED' } });
  await pago.consultarEstadoPagoMembresia('REF-1', { 'x-token': 't' });
  l = llamadasSerializadas()[0];
  assert.equal(l.fn, 'axiosClient.get');
  assert.equal(l.a[0], 'simulado-VITE_API_BASE_URL/membresia/seguridad/consultar/estado/REF-1');
  assert.deepEqual(l.a[1], { headers: { 'x-token': 't' }, validateStatus: '[fn]' });
  assert.equal(globalThis.__calls[0].a[1].validateStatus(404), true);

  const sync = await cargarServicio('src/app/services/admin/gobernanzaHerenciaSelectionBuilderService.ts');
  prepararRed({ data: { insertadosEnCountersGlobal: 3 } });
  await sync.postConfigTenantTipoSincronizarJerarquiaCountersGlobales();
  assert.deepEqual(llamadasSerializadas()[0].a, ['/api/config/tenant/tipo/sincronizar/jerarquia/counters-globales', { method: 'POST' }]);
});


test('opciones de membres?a: adapta cat?logos legacy y descarta tipos inv?lidos', async () => {
  const s = await cargarServicio('src/app/services/admin/configuracionmembresiaService.ts');
  for (const key of ['tiposPago', 'tipos', 'items']) {
    prepararRed({ data: { [key]: [' Mensual ', '', null, { id: 'a', tipo: 'Anual', duracionHoras: '8760', activo: false }], metodosPago: [{ codigo: 'CARD' }] } });
    const opciones = await s.cargarOpcionesPagoMembresia();
    assert.deepEqual(opciones.tiposPago.map(t => [t.codigo, t.nombre, t.duracionHoras, t.estado]), [
      ['Mensual', 'Mensual', null, true], ['a', 'Anual', 8760, false],
    ]);
    assert.deepEqual(opciones.metodosPago, [{ codigo: 'CARD' }]);
  }
  prepararRed(['Diario']);
  assert.equal((await s.cargarOpcionesPagoMembresia()).tiposPago[0].codigo, 'Diario');
  prepararRed({ data: { tiposPago: 'incorrecto', metodosPago: null } });
  assert.deepEqual(await s.cargarOpcionesPagoMembresia(), { tiposPago: [], metodosPago: [] });
  prepararRed(null, new Error('Servidor no disponible'));
  await assert.rejects(() => s.cargarOpcionesPagoMembresia(), /Servidor no disponible/);
});
