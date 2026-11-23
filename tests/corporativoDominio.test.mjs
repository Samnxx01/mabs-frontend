import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const sociedades = await cargarServicio('src/app/services/admin/sociedadesCorporativasDominioService.ts');
const sectores = await cargarServicio('src/app/services/admin/sectorIndustriaDominioService.ts');
const direcciones = await cargarServicio('src/app/services/admin/direccionCorporativaDominioService.ts');
const id = 'a'.repeat(24);

test('sociedades: permisos explícitos prevalecen sobre propiedad y fallback legacy', () => {
    assert.deepEqual(sociedades.permisosSociedad({ esPropio: true, puedeModificar: false, puedeEliminar: false }), { modificar: false, eliminar: false });
    assert.deepEqual(sociedades.permisosSociedad({ esPropio: false, puedeModificar: true }), { modificar: true, eliminar: false });
    assert.deepEqual(sociedades.permisosSociedad({}), { modificar: true, eliminar: true });
});

test('sociedades: normaliza catálogos y relaciones de edición sin mutar el registro', async () => {
    prepararRed({ data: [{ iud: id }], sociedades: [{ nombre_sociedad: 'Empresa' }] });
    const catalogos = await sociedades.cargarSociedadesCorporativas();
    assert.equal(catalogos.tiposSociedad[0].iud, id);
    assert.equal(catalogos.sociedades.length, 1);
    prepararRed({});
    assert.deepEqual(await sociedades.cargarSociedadesCorporativas(), { tiposSociedad: [], sociedades: [] });
    const registro = { _id: id, nombre_sociedad: 'Empresa', tipo_sociedad: { _id: id, tipo_sociedad: 'SAS' } };
    const original = structuredClone(registro);
    assert.deepEqual(sociedades.prepararEdicionSociedad(registro), { id, form: { nombre_sociedad: 'Empresa', tipo_sociedad: id } });
    assert.equal(sociedades.etiquetaTipoSociedad(registro, []), 'SAS');
    assert.equal(sociedades.etiquetaTipoSociedad({ ...registro, tipo_sociedad: id }, [registro.tipo_sociedad]), 'SAS');
    assert.deepEqual(registro, original);
});

test('sociedades: validaciones y permisos bloquean escrituras antes del HTTP', async () => {
    prepararRed({});
    await assert.rejects(() => sociedades.guardarSociedadCorporativa('', { nombre_sociedad: ' ', tipo_sociedad: id }), /Completa/);
    await assert.rejects(() => sociedades.eliminarSociedadCorporativa({ _id: id, puedeEliminar: false }), /permiso/);
    await assert.rejects(() => sociedades.eliminarSociedadCorporativa({}), /ID/);
    assert.equal(llamadasSerializadas().length, 0);
    await sociedades.guardarSociedadCorporativa('', { nombre_sociedad: ' Empresa ', tipo_sociedad: id });
    await sociedades.guardarSociedadCorporativa(id, { nombre_sociedad: ' Editada ', tipo_sociedad: id });
    const llamadas = llamadasSerializadas();
    assert.equal(llamadas[0].a[1].method, 'POST');
    assert.equal(llamadas[1].a[1].method, 'PUT');
    assert.equal(llamadas[1].a[1].body.nombre_sociedad, 'Editada');
    assert.equal(llamadas[1].a[1].useAuth, true);
});

test('sectores: respeta prioridad de registro directo, jerarquía y propiedad', () => {
    const propio = { _id: id, esPropio: true };
    const jerarquia = { _id: 'b'.repeat(24), perteneceJerarquia: true };
    assert.equal(sectores.seleccionarSectorExistente({ sector: propio, sectores: [jerarquia] }), propio);
    assert.equal(sectores.seleccionarSectorExistente({ sectores: [propio, jerarquia] }), jerarquia);
    assert.equal(sectores.seleccionarSectorExistente({ sectores: [propio] }), propio);
    assert.equal(sectores.seleccionarSectorExistente({ sectores: [{}] }), null);
    assert.equal(sectores.seleccionarSectorExistente(null), null);
});

test('sectores: prepara número de empleados y conserva la elección entre alta y edición', async () => {
    prepararRed({});
    const form = { sector_empresarial: ' Comercio ', numero_empleados: '12' };
    assert.equal(await sectores.guardarSectorEmpresa(form, false, null), 'registrado');
    assert.equal(await sectores.guardarSectorEmpresa(form, true, { _id: id }), 'actualizado');
    const llamadas = llamadasSerializadas();
    assert.deepEqual(llamadas[0].a[1].body, { sector_empresarial: 'Comercio', numero_empleados: 12 });
    assert.equal(llamadas[0].a[1].method, 'POST');
    assert.equal(llamadas[1].a[1].method, 'PUT');
    assert.equal(form.sector_empresarial, ' Comercio ');
});

test('sectores: no escribe con permisos denegados o identificador ausente', async () => {
    prepararRed({});
    const form = { sector_empresarial: 'Comercio', numero_empleados: '1' };
    await assert.rejects(() => sectores.guardarSectorEmpresa(form, true, { _id: id, puedeModificar: false }), /permiso/);
    await assert.rejects(() => sectores.guardarSectorEmpresa(form, true, {}), /ID/);
    await assert.rejects(() => sectores.eliminarSectorEmpresa({ _id: id, puedeEliminar: false }), /permiso/);
    assert.equal(llamadasSerializadas().length, 0);
});

test('direcciones: convierte relaciones y referencias legacy a un borrador sin mutaciones', () => {
    const registro = { departamento_estado: { Id: 2, _id: id }, ciudad: { ciudadId: 10, _id: id }, prefijo: { iud: id }, telefono_empresa: '123' };
    const original = structuredClone(registro);
    const form = direcciones.formularioDireccionCorporativa(registro);
    assert.equal(form.depId, '2');
    assert.equal(form.ciudadId, '10');
    assert.equal(form.prefijoId, id);
    assert.equal(form.depObjectId, id);
    assert.equal(form.paisId, '1');
    assert.equal(direcciones.formularioDireccionCorporativa({ depId: 3 }).depId, '3');
    assert.deepEqual(registro, original);
});

test('direcciones: catálogo geográfico compara ids numéricos y texto y conserva nombres legacy', () => {
    const ciudades = [{ ciudadId: 10, nombre_ciudad: 'Medellín' }];
    const departamentos = [{ departamentoId: 2, ciudades, nombre_Departamento: 'Antioquia' }];
    assert.equal(direcciones.ciudadesDepartamento(departamentos, '2'), ciudades);
    assert.deepEqual(direcciones.ciudadesDepartamento(departamentos, ''), []);
    assert.deepEqual(direcciones.ciudadesDepartamento(departamentos, '99'), []);
    assert.deepEqual(direcciones.etiquetasDireccionCorporativa({ depId: '2', ciudadId: '10', prefijoId: id }, departamentos, [{ iud: id, prefijoTelefonicoPais: '+57' }]), { departamento: 'Antioquia', ciudad: 'Medellín', prefijo: '+57' });
    assert.equal(direcciones.etiquetaDepartamentoCatalogo({ departamentoId: 2 }), 'Antioquia');
});

test('direcciones: actualizar excluye ids auxiliares y exige id antes de la petición', async () => {
    prepararRed({ ok: true });
    const form = { paisId: '1', depId: '2', ciudadId: '10', prefijoId: id, telefono_empresa: '123', correo_empresa: 'empresa@example.test', horario_atencion: '8-5', depObjectId: 'interno' };
    await assert.rejects(() => direcciones.actualizarDireccionCorporativa(null, form), /ID/);
    assert.equal(llamadasSerializadas().length, 0);
    await direcciones.actualizarDireccionCorporativa({ iud: id }, form);
    const llamada = llamadasSerializadas()[0];
    assert.equal(llamada.a[1].method, 'PUT');
    assert.equal('depObjectId' in llamada.a[1].body, false);
    assert.equal(llamada.a[1].body.ciudadId, '10');
});

test('direcciones: adapta ambas respuestas de listado y enriquece el alta sin mutar la respuesta', async () => {
    for (const response of [[{ iud: id }], { direcciones: [{ iud: id }] }]) {
        prepararRed(response);
        assert.equal((await direcciones.cargarDireccionCorporativa()).iud, id);
    }
    prepararRed({});
    assert.equal(await direcciones.cargarDireccionCorporativa(), null);
    const response = { ok: true, direccion: { iud: id } };
    prepararRed(response);
    const alta = await direcciones.crearDireccionCorporativa({ depId: '2', ciudadId: '10', prefijoId: id });
    assert.equal(alta.direccion.depId, '2');
    assert.equal('depId' in response.direccion, false);
});
