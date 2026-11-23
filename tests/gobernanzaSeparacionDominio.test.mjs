import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const { crearContextoDiferido } = await cargarServicio('src/app/utils/contextoDiferido.ts');
const { crearSelectoresReglasGobernanza } = await cargarServicio('src/app/services/gobernanza/selectoresReglasGobernanzaService.ts');
const { crearSelectoresPermisosGobernanza } = await cargarServicio('src/app/services/gobernanza/selectoresPermisosGobernanzaService.ts');
const carga = await cargarServicio('src/app/services/gobernanza/support/parametrosGobernanzaHydrate.ts');
const id = 'a'.repeat(24);
const otroId = 'b'.repeat(24);

test('contexto diferido: crear el contexto no adelanta lecturas ni accede a declaraciones futuras', () => {
    let lecturas = 0;
    const contexto = crearContextoDiferido({
        primero: () => { lecturas++; return primero; },
        despues: () => despues,
    });
    assert.equal(lecturas, 0);
    const primero = 'listo';
    assert.equal(contexto().primero, 'listo');
    assert.equal(lecturas, 1);
    assert.throws(() => contexto().despues, ReferenceError);
    const despues = 'posterior';
    assert.equal(contexto().despues, 'posterior');
});

test('contexto diferido: cada render conserva su cierre y no sustituye valores del anterior', () => {
    const render = valor => crearContextoDiferido({ valor: () => valor });
    const anterior = render('antes');
    const actual = render('ahora');
    assert.equal(anterior().valor, 'antes');
    assert.equal(actual().valor, 'ahora');
    assert.deepEqual(Object.keys(actual()), ['valor']);
});

test('selectores: instanciar y leer un campo no consulta estado ajeno', () => {
    let lecturasAjenas = 0;
    const getContext = crearContextoDiferido({
        formData: () => ({ ep: { campo: 'valor' } }),
        tenantGlobalActor: () => { lecturasAjenas++; throw new Error('No debe leerse'); },
    });
    const reglas = crearSelectoresReglasGobernanza(getContext);
    assert.equal(lecturasAjenas, 0);
    assert.equal(reglas.getFieldValue('ep', 'campo'), 'valor');
    assert.equal(reglas.getFieldValue('ep', 'ausente'), '');
    assert.equal(lecturasAjenas, 0);
});

test('alcance: conserva acceso por actor y restricción del modo superAdmin', () => {
    const ctx = { actorTieneScopeTenantSuperAdmin: false, actorTieneGlobal: true, actorTieneScopeTenantGlobal: true, mode: 'full' };
    const reglas = crearSelectoresReglasGobernanza(() => ctx);
    assert.equal(reglas.endpointDisponibleParaScope({ actor: 'ambos' }), true);
    assert.equal(reglas.endpointDisponibleParaScope({ actor: 'tenantSuperAdmin' }), false);
    assert.equal(reglas.endpointDisponibleParaScope({ actor: 'tenantGlobal' }), true);
    ctx.mode = 'superAdmin';
    assert.equal(reglas.endpointDisponibleParaScope({ actor: 'tenantGlobal' }), false);
    ctx.actorTieneScopeTenantSuperAdmin = true;
    ctx.actorTieneGlobal = false;
    assert.equal(reglas.endpointDisponibleParaScope({ actor: 'tenantGlobal' }), true);
});

test('reglas: contexto API exclusivo se excluye y contexto view o legacy se conserva', () => {
    const reglas = crearSelectoresReglasGobernanza(() => ({ contextos: [{ id, tipoContexto: 'api' }, { id: otroId, tipoContexto: 'view' }] }));
    assert.equal(reglas.reglaCumpleContextoViewReglasGlobales(null), false);
    assert.equal(reglas.reglaCumpleContextoViewReglasGlobales({ contextoDefi: [id] }), false);
    assert.equal(reglas.reglaCumpleContextoViewReglasGlobales({ contextoDefi: [{ _id: otroId }] }), true);
    assert.equal(reglas.reglaCumpleContextoViewReglasGlobales({ contextoDefi: [] }), true);
    assert.equal(reglas.normalizarRolReglasGlobales(' super-admin '), 'SUPER_ADMIN');
});

test('políticas runtime: adapta ids poblados y descarta referencias vacías', () => {
    const reglas = crearSelectoresReglasGobernanza(() => ({}));
    assert.deepEqual(reglas.parsePoliticasRuntimeIdsFromRule({ politicasRuntimeIds: [id, { _id: otroId }, null, ''] }), [id, otroId]);
    assert.deepEqual(reglas.parsePoliticasRuntimeIdsFromRule(null), []);
});

test('usuarios: respeta rama seleccionada, deduplica y filtra roles privilegiados para reglas globales', () => {
    const permisos = crearSelectoresPermisosGobernanza(() => ({}));
    const jerarquia = { tenantsGlobales: [
        { tenantGlobal: { iud: 'tg1' }, usuarios: [{ iud: 'u1', correo: 'a@example.test', rol: 'CLIENTE' }, { iud: 'dios', rol: 'DIOS' }], usuariosTenantSuperAdmin: [{ iud: 'sa', rol: 'SUPERADMIN' }], hijos: [{ usuarios: [{ iud: 'u1', correo: 'a@example.test', rol: 'CLIENTE' }, { iud: 'u2', rol: 'CLIENTE' }] }] },
        { tenantGlobal: { iud: 'tg2' }, usuarios: [{ iud: 'ajeno', rol: 'CLIENTE' }] },
    ] };
    const copia = structuredClone(jerarquia);
    assert.deepEqual(permisos.collectUsuariosListaParaTenantGlobal(jerarquia, 'tg1', { globalesReglas: true }).map(u => u.id), ['u1', 'u2']);
    assert.deepEqual(permisos.collectUsuariosListaParaTenantGlobal(jerarquia, 'tg1').map(u => u.id), ['u1', 'dios', 'sa', 'u2']);
    assert.deepEqual(permisos.collectUsuariosListaParaTenantGlobal(jerarquia, 'inexistente'), []);
    assert.deepEqual(jerarquia, copia);
});

test('permisos: recorta la selección al techo de la regla elegida sin mutar la entrada', () => {
    const ctx = { getFieldValue: (_, campo) => campo === 'heredaGlobal' ? 'regla' : '', ruleCatalog: { regla: { recurso: ['v1', { _id: 'v2' }], accionesUsu: ['a1'] } }, herenciasUsuario: [], tenantGlobalActor: {} };
    const permisos = crearSelectoresPermisosGobernanza(() => ctx);
    const vistas = ['v1', 'v2', 'ajena'], acciones = ['a1', 'ajena'];
    assert.deepEqual(permisos.recortarSeleccionAlTechoRegla('perm-usuario-tenant-global', vistas, acciones), { vistas: ['v1', 'v2'], acciones: ['a1'] });
    assert.deepEqual(permisos.recortarSeleccionAlTechoRegla('otro-endpoint', vistas, acciones), { vistas, acciones });
    assert.equal(vistas.length, 3);
    assert.equal(acciones.length, 2);
});

test('herencias: combina relaciones pobladas y actor TG sin sustituir su identificador', () => {
    const ctx = { tenantGlobalActor: { tenantGlobalId: 'tg1' }, tenantGlobales: [{ id: 'tg1', label: 'Mi tenant' }], herenciasUsuario: [{ heredaGlobal: { _id: 'h1' }, tenantCorporativo: { _id: 'c1', razon_social: 'Empresa' } }] };
    const permisos = crearSelectoresPermisosGobernanza(() => ctx);
    assert.deepEqual(permisos.getTenantGlobalOptionsForPermUsuario(), [{ id: 'tg1', label: 'Mi tenant' }]);
    assert.equal(permisos.getCorporativoByHerencia('h1'), 'Empresa | c1');
    assert.equal(permisos.getCorporativoByHerencia('ausente'), null);
});

test('carga: modo reglas pide los mismos catálogos y no fuerza selects completos', () => {
    const bundles = carga.resolveHydrateBundles({ mode: 'full', activeSection: 'reglas', isRulesMode: true });
    assert.deepEqual([...bundles].sort(), ['reglas', 'selectsLite', 'vistas', 'jerarquiaUsuarios', 'contextos', 'tenantsDestino'].sort());
    assert.equal(bundles.has('selects'), false);
});

test('caché: deduplica consultas, conserva filtros y permite invalidar después de escribir', async () => {
    carga.invalidarReglasCache();
    prepararRed({ reglas: [id] });
    const params = { tenantGlobal: id, soloActivos: true };
    await Promise.all([carga.fetchReglasTenantCached(params), carga.fetchReglasTenantCached(params)]);
    assert.equal(llamadasSerializadas().length, 1);
    assert.match(llamadasSerializadas()[0].a[0], /tenantGlobal=aaaaaaaaaaaaaaaaaaaaaaaa&soloActivos=true/);
    carga.invalidarReglasCache();
    await carga.fetchReglasTenantCached(params);
    assert.equal(llamadasSerializadas().length, 2);
});

test('caché: un fallo no queda cacheado y los objetos mal serializados no entran en la query', async () => {
    carga.invalidarReglasCache();
    prepararRed(null, new Error('fallo de red'));
    await assert.rejects(() => carga.fetchReglasTenantCached({ tenantGlobal: id }), /fallo/);
    prepararRed({ reglas: [] });
    await carga.fetchReglasTenantCached({ tenantGlobal: id });
    assert.equal(llamadasSerializadas().length, 1);
    carga.invalidarReglasCache();
    prepararRed({});
    await carga.fetchReglasTenantCached({ tenantGlobal: '[object Object]' });
    assert.equal(llamadasSerializadas()[0].a[0], '/api/config/tenant/listar/reglas');
});
