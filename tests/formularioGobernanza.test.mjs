// Fija lo sacado del formulario de gobernanza y las ramas por alcance de usuarios/tenants.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cargarProveedor } from './helpers/trazaProveedor.mjs';
import { cargarServicio } from './helpers/bundleServicio.mjs';
import { cargarFormulario, clavesDeContexto, ejecutarEscenario } from './helpers/escenariosFormGobernanza.mjs';

// Los módulos de gobernanza se cargan con el mismo sustituto de red que el formulario.
const carpeta = path.join(process.cwd(), 'tests');
const modulo = (ruta) => cargarProveedor(`import * as m from '@/${ruta}'; export const todo = m;`, carpeta, {
  reales: /services\/gobernanza\/|services\/acceso\/|utils\/(esDios|entityPublicId)|hooks\/gobernanza\/formulario\//,
  exportar: 'todo',
});
const alcance = await cargarServicio('src/app/services/acceso/alcanceUsuarios.ts');
const campos = await modulo('app/services/gobernanza/formulario/camposTenant');
const nivel = await modulo('app/services/gobernanza/formulario/nivelTenant');
const tabla = await modulo('app/services/gobernanza/formulario/tablaReglaDios');
const manejadores = await modulo('app/hooks/gobernanza/formulario/crearManejadoresFormulario');
globalThis.__prov = { anotar: () => {}, externo: () => undefined };
const plano = (x) => JSON.parse(JSON.stringify(x));

test('cada rama por alcance conserva su comparación exacta', () => {
  for (const s of ['SUPER_ADMIN', 'TENANT_GLOBAL', 'CORPORATIVO', 'super_admin', ' SUPER_ADMIN', '', null, undefined, 0, {}]) {
    assert.equal(alcance.esAlcanceSuperAdmin(s), s === 'SUPER_ADMIN');
    assert.equal(alcance.esAlcanceTenantGlobal(s), s === 'TENANT_GLOBAL');
    assert.equal(alcance.esAlcanceCorporativo(s), s === 'CORPORATIVO');
    assert.equal(alcance.esAlcanceSuperAdminOTenantGlobal(s), s === 'SUPER_ADMIN' || s === 'TENANT_GLOBAL');
    assert.equal(alcance.esAlcanceDeJerarquia(s), s === 'SUPER_ADMIN' || s === 'TENANT_GLOBAL' || s === 'CORPORATIVO');
    for (const rol of ['DIOS', 'dios', 'ADMIN', undefined]) {
      assert.equal(alcance.rolVisibleEnAlcance(s, rol), s !== 'TENANT_GLOBAL' || rol !== 'DIOS');
    }
  }
});

test('herencias, actor y selección de recursos', () => {
  assert.equal(campos.resumenJwtActor(null), null);
  assert.equal(campos.resumenJwtActor({ tenantGlobalId: ' g ' }), 'JWT: SIN_ROL | TSA:- | TG:g | TC:-');
  assert.deepEqual(plano(campos.seleccionDesdeHerencia([{ _id: 'h', vistas: [{ _id: 'v' }, ''], acciones: ['a'] }], 'h')), { vistas: ['v'], acciones: ['a'] });
  assert.deepEqual(plano(campos.seleccionDesdeHerencia([], 'h')), { vistas: [], acciones: [] });
  const tgs = campos.tenantsDeHerencias([{ tenantGlobal: 't', vistas: [1] }, { tenantGlobal: 't', vistas: [1, 2] }, {}]);
  assert.deepEqual(plano(tgs), [{ id: 't', label: 't', vistas: 1, acciones: 0 }]);
  const recursos = [{ _id: '1', name: 'Ventas', path: '/a' }, { _id: '2', name: 'Caja', path: '/b' }];
  assert.deepEqual(plano(tabla.idsAlSeleccionarTodas(['9'], recursos, ' CAJA ')), ['9', '2']);
  assert.deepEqual(plano(tabla.idsAlSeleccionarTodas(['9'], recursos, '  ')), ['1', '2']);
  assert.deepEqual(plano(tabla.alternarIds(['a', 'b'], ['a'], false)), ['b']);
});

test('al cambiar el nivel se limpian los campos dependientes en orden', () => {
  const opciones = [{ id: 'c', label: 'NVL 2' }, { id: 'l', label: 'LIBRE' }];
  assert.deepEqual(plano(nivel.camposAlCambiarNivel(opciones, 'c', true, { tenantGlobalId: ' t ' })), [['coporativo', ''], ['tenantGlobalRef', 't']]);
  assert.deepEqual(plano(nivel.camposAlCambiarNivel(opciones, 'l', true, null)), [['coporativo', ''], ['tenantGlobalRef', ''], ['ownerType', '']]);
});

test('cambiar el tenant en desactivar/eliminar limpia y recarga en el mismo orden', () => {
  const llamadas = [];
  const contexto = new Proxy({}, { get: (_, nombre) => (...a) => llamadas.push([nombre, typeof a[0] === 'function' ? a[0]({}) : a]) });
  manejadores.crearManejadoresFormulario({ id: 'e' }, contexto).alCambiarTenantBaja({ target: { value: 't' } });
  assert.deepEqual(llamadas.map((l) => (l[0] === 'setFieldValue' ? l[1][1] : l[0])), [
    'tenantGlobal', 'herenciaAsociada', 'tenantCorporativo', 'vistaObjetivoId', 'id',
    'setHerenciaAsociadaOptionsByEndpoint', 'setHerenciaAsociadaDataByEndpoint', 'setVistasDesactivarSeleccion',
    'fetchHerenciasConReglasParaTenant',
  ]);
});

test('el formulario se pinta y responde a sus manejadores en escenarios variados', async () => {
  const fuente = readFileSync('src/app/presentation/pages/admin/gobernanza/GobernanzaFormFieldsInner.tsx', 'utf8').replace(/\r\n/g, '\n');
  const claves = clavesDeContexto(fuente);
  const Formulario = await cargarFormulario();
  let eventos = 0;
  for (let semilla = 1; semilla <= 400; semilla += 1) {
    const r = await ejecutarEscenario(Formulario, claves, semilla * 7919);
    assert.equal(r.error, undefined, `${semilla} ${r.endpoint}`);
    for (const e of r.eventos) assert.equal(e.error, undefined, `${semilla} ${r.endpoint} ${e.nombre}`);
    eventos += r.eventos.length;
  }
  assert.ok(eventos > 5000);
});
