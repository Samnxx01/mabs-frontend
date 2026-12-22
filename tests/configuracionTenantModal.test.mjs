import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const src = (ruta) => new URL(`../src/app/${ruta}`, import.meta.url);
const alta = cargarTsPuro(src('services/gobernanza/altaTenantResultadoVista.ts'), {
  '@/app/services/gobernanza/support/gobernanzaEntityId': { gobernanzaEntityId: (v) => String(v ?? '') },
  '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints': { esEndpointCreacionSaDocumento: () => false },
});
const resultado = cargarTsPuro(src('services/gobernanza/resultadoOperacionVista.ts'), { '@/app/services/gobernanza/altaTenantResultadoVista': alta });
const { construirConfiguracionTenant } = cargarTsPuro(src('services/gobernanza/configuracionTenantVista.ts'), { '@/app/services/gobernanza/resultadoOperacionVista': resultado });
const mapa = (filas) => Object.fromEntries(JSON.parse(JSON.stringify(filas)).map((f) => [f.etiqueta, f.valores]));
const selects = { apisDominios: [{ id: 'd2', label: 'Local' }, { id: 'dc', label: 'Empresa' }], accionesUsu: [{ id: 'a', label: 'GET' }] };
const detalle = {
  tipo_tenant: 't', rolesMabs: 'r', apisDominios: 'dc', apisDominiosIds: ['d1', 'd2'], accionesUsu: ['a'],
  labels: { tipo_tenant: 'SuperAdmin (SA)', rolesMabs: 'SUPER ADMIN', apisDominios: 'Producción' },
};

test('separa el dominio del tenant del de su corporativo y usa los nombres del backend', () => {
  assert.deepEqual(mapa(construirConfiguracionTenant(detalle, selects, { id: 'x', codigoJerarquia: 'SA-0002', codigoPadre: 'SA-0001' })), {
    Código: ['SA-0002'], 'Depende de': ['SA-0001'], 'Tipo de tenant': ['SuperAdmin (SA)'], Rol: ['SUPER ADMIN'],
    'Dominio principal': ['Producción'], 'Dominios adicionales': ['Local'], 'Acciones permitidas': ['GET'], 'Dominio del corporativo': ['Empresa'],
  });
});

test('avisa cuando el dominio del corporativo no está en el catálogo', () => {
  const filas = mapa(construirConfiguracionTenant(detalle, { ...selects, apisDominios: [] }));
  assert.deepEqual(filas['Dominio del corporativo'], ['No figura entre los dominios activos']);
});

test('solo indica que es raíz cuando conoce su jerarquía', () => {
  assert.equal(mapa(construirConfiguracionTenant(detalle, selects))['Depende de'], undefined);
  assert.deepEqual(mapa(construirConfiguracionTenant(detalle, selects, { id: 'x' }))['Depende de'], ['Ninguno (tenant raíz)']);
});

const permisos = cargarTsPuro(src('services/gobernanza/permisosTenantVista.ts'), {
  '@/app/services/gobernanza/herenciaBaseSa': cargarTsPuro(src('services/gobernanza/herenciaBaseSa.ts')),
  '@/app/services/gobernanza/resultadoOperacionVista': resultado });

test('resume la regla del tenant con dominios, acciones, políticas y vistas', () => {
  const [regla] = permisos.construirReglasTenant([{
    iud: 'r1', securityPlatform: true, apisDominios: ['d2', 'otro'], accionesUsu: [{ method: 'GET' }, null],
    politicasRuntimeIds: [{ codigo: 'BYPASS_DOMINIOS' }], recurso: [{ _id: 'v', name: 'Roles', path: '/admin/roles' }, null],
  }], selects);
  assert.equal(regla.titulo, 'Regla');
  assert.equal(regla.vistas.length, 1);
  assert.deepEqual(mapa(regla.filas), {
    'Regla de plataforma': ['Sí'], Dominios: ['Local', 'No figura entre los dominios activos'],
    'Acciones permitidas': ['GET'], Políticas: ['BYPASS_DOMINIOS'],
  });
});

test('usa el dominio en texto de las reglas antiguas y numera cuando hay varias', () => {
  const reglas = permisos.construirReglasTenant([{ dominioTenatGlobales: 'https://a.com' }, {}], selects);
  assert.deepEqual(mapa(reglas[0].filas).Dominios, ['https://a.com']);
  assert.equal(reglas[1].titulo, 'Regla 2 de 2');
});

test('la herencia base es del tenant; quien la guardó aparece solo como autor', () => {
  const base = {
    fuenteHerencia: 'tenantSuperAdmin',
    rolId: { rol: 'DIOS' }, usuarioId: { correo: 'a@b.co', perfilSuperAdmin: { nombre: 'Ana', apellido: 'Ruiz' } }, acciones: [{ method: 'PUT' }], heredaGlobal: null, fuente: null,
  };
  const meta = { id: 'x', codigoJerarquia: 'SA-0002', rolNombre: 'SUPER ADMIN' };
  const [delTenant, delUsuario] = permisos.construirHerenciasTenant([base, { ...base, rolId: { rol: 'SUPER ADMIN' }, heredaGlobal: 'regla' }], meta);
  assert.deepEqual(mapa(delTenant.filas), {
    'Aplica a': ['SA-0002 · SUPER ADMIN'], 'Registrada por': ['Ana Ruiz · a@b.co · rol DIOS'], 'Acciones permitidas': ['PUT'],
  });
  assert.deepEqual(mapa(delUsuario.filas), { 'Aplica a': ['Ana Ruiz · a@b.co'], Rol: ['SUPER ADMIN'], 'Acciones permitidas': ['PUT'] });
});

const pagina = cargarTsPuro(src('services/gobernanza/consultaTenantPagina.ts'), {
  '@/app/config/gobernanza/support/gobernanzaTipoSectionConstants': cargarTsPuro(src('config/gobernanza/support/gobernanzaTipoSectionConstants.ts')),
  '@/app/services/gobernanza/support/parametrosGobernanzaConstants': { TENANT_SUPERADMIN_SCOPE_PREFIX: '__tsa_scope__:' },
});

test('cada página SA ofrece su consulta y las de tenant global ninguna', () => {
  assert.deepEqual([
    pagina.tipoConsultaTenant('reglas', false), pagina.tipoConsultaTenant('permisos', false),
    pagina.tipoConsultaTenant('gobernanza', true), pagina.tipoConsultaTenant('reglas-tg', false),
  ], ['reglas', 'herencias', 'configuracion', null]);
  assert.deepEqual([pagina.saDeAlcanceElegido('__tsa_scope__:sa2'), pagina.saDeAlcanceElegido('tg1')], ['sa2', '']);
});

const servicio = (respuesta, pedidos = []) => cargarTsPuro(src('services/gobernanza/consultaTenantSaService.ts'), {
  '@/app/services/admin/parametrosGobernanzaService': {
    getCreacionUsuTenantSuperadminFormulario: async () => respuesta,
    getPermisosCreacionAdminTenantGlobal3: async (qs) => { pedidos.push(String(qs)); return respuesta; },
  },
  '@/app/services/gobernanza/support/parametrosGobernanzaHydrate': { invalidarReglasCache() {}, fetchReglasTenantCached: async (p) => { pedidos.push(p.tenantSuperTenant); return respuesta; } },
  '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers': {
    idsPermisoRefsCoinciden: (a, b) => (a?._id ?? a) === b, pickArray: (r, claves) => claves.map((c) => r?.[c]).find(Array.isArray) ?? [], toMongoIdQueryParam: (v) => v,
  },
}, { URLSearchParams, Error });

test('solo entrega las reglas y herencias del tenant pedido', async () => {
  const pedidos = [];
  const reglas = await servicio({ data: [{ n: 1, generacionTenatGlobales: [{ _id: 'sa2' }] }, { n: 2, generacionTenatGlobales: ['sa1'] }, { n: 3 }] }, pedidos).consultarReglasTenantSa('sa2');
  const herencias = await servicio({ data: [
    { n: 1, fuenteHerencia: 'tenantSuperAdmin', tenantSuperTenant: 'sa2' }, { n: 2, fuenteHerencia: 'tenantSuperAdmin', tenantSuperTenant: 'sa1' },
    { n: 3, fuenteHerencia: 'tenantGlobal', tenantSuperTenant: 'sa2' },
  ] }, pedidos).consultarHerenciasTenantSa('sa2');
  assert.deepEqual([reglas.map((r) => r.n).join(), herencias.map((h) => h.n).join()], ['1', '1']);
  assert.deepEqual(pedidos, ['sa2', 'tenantSuperTenant=sa2&incluirSuperAdmin=true&soloActivos=true']);
  await assert.rejects(servicio({}).consultarConfiguracionTenantSa('sa2'), /no devolvió la configuración/);
});

const montar = (consultar, sugerido = '') => montarHookPuro(
  src('hooks/gobernanza/useConsultaTenant.ts'), 'useConsultaTenant', { sugerido }, {}, { Error }, (p) => p.sugerido, consultar,
);

test('al abrir consulta el tenant elegido en el formulario y muestra el error del servidor', async () => {
  const pedidos = [];
  const hook = montar(async (id) => { pedidos.push(id); throw new Error('Sin alcance'); }, 'sa2');
  hook.render().cambiarApertura(true);
  const estado = await hook.asentar();
  assert.deepEqual(pedidos, ['sa2']);
  assert.deepEqual([estado.abierto, estado.error, estado.cargando, estado.datos], [true, 'Sin alcance', false, null]);
});

test('ignora la respuesta tardía del tenant anterior', async () => {
  const pendientes = {};
  const hook = montar((id) => new Promise((ok) => { pendientes[id] = () => ok({ id }); }));
  const estado = hook.render();
  estado.elegirTenant('a');
  estado.elegirTenant('b');
  pendientes.b();
  await hook.asentar();
  pendientes.a();
  assert.equal((await hook.asentar()).datos.id, 'b');
});

test('desglosa reglas compartidas y exclusivas sin duplicar ni atribuir reglas generales', () => {
  const alcance = cargarTsPuro(src('services/gobernanza/support/diosReglaAlcanceHelpers.ts'), {
    '@/app/services/gobernanza/support/saJerarquiaLabels': {},
  });
  const { agruparReglasPorUsuario } = cargarTsPuro(src('services/gobernanza/reglasPorUsuario.ts'), {
    './support/diosReglaAlcanceHelpers': alcance,
    './support/parametrosGobernanzaPureHelpers': { idsPermisoRefsCoinciden: (ref, id) => (ref?._id ?? ref) === id },
  });
  const docs = [['a', 'a', { _id: 'b' }], ['b'], [], ['otro'], undefined].map((usuariosAlcanceIds, i) => ({ usuariosAlcanceIds, iud: String(i) }));
  const grupos = agruparReglasPorUsuario(docs, permisos.construirReglasTenant(docs, selects), {
    id: 'sa', usuarioId: 'a', usuarioNombre: 'Ana', usuariosJerarquia: [{ id: 'b', nombre: 'Luis', correo: 'b@example.org' }],
  });
  assert.equal(grupos.length, 4);
  assert.equal(grupos[0].nombre, 'Ana · Principal');
  assert.equal(grupos[1].nombre, 'Luis (b@example.org)');
  assert.equal(grupos.map(g => g.reglas.map(r => r.clave).join()).join('|'), '0|0,1|2,4|3');
  assert.equal(grupos[0].reglas[0].titulo, 'Regla');
});

test('actualizar SA separa la base del autor y agrupa solo herencias disponibles por usuario', () => {
  const { gruposHerenciaSa } = cargarTsPuro(src('services/gobernanza/herenciasPorUsuario.ts'), {
    './herenciaBaseSa': cargarTsPuro(src('services/gobernanza/herenciaBaseSa.ts')),
    './support/diosReglaAlcanceHelpers': cargarTsPuro(src('services/gobernanza/support/diosReglaAlcanceHelpers.ts'), {
      '@/app/services/gobernanza/support/saJerarquiaLabels': {},
    }),
    './support/parametrosGobernanzaPureHelpers': { idsPermisoRefsCoinciden: (ref, id) => (ref?._id ?? ref) === id },
  });
  const base = { fuenteHerencia: 'tenantSuperAdmin', usuarioId: 'a' };
  const datos = { base, uno: { ...base, fuente: 'r' }, dos: { ...base, usuarioId: { _id: 'a' }, heredaGlobal: 'r2' },
    oculto: { ...base, fuente: 'r3', usuarioId: 'b' }, tg: { fuenteHerencia: 'tenantGlobal', usuarioId: 'a' } };
  const grupos = gruposHerenciaSa(['base', 'uno', 'dos', 'tg'].map(id => ({ id })), datos,
    { id: 'sa', usuarioId: 'a', usuarioNombre: 'Ana', usuariosJerarquia: [{ id: 'b', nombre: 'Luis' }] });
  assert.equal(grupos.map(g => g.ids.join()).join('|'), 'base|uno,dos||tg');
  assert.equal(grupos[1].nombre, 'Ana · Principal');
  assert.equal(grupos[2].nombre, 'Luis');
});