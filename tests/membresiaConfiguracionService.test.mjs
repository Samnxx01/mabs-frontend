import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const servicio = await cargarServicio('src/app/services/admin/membresiaConfiguracionService.ts');
const edicion = await cargarServicio('src/app/services/admin/membresiaEdicionService.ts');
const monedas = await cargarServicio('src/app/services/admin/gestionmonedasService.ts');
const comisiones = await cargarServicio('src/app/services/admin/comisionesService.ts');

const formulario = () => ({
    nombreMembresia: ' Plan ', descripcion: ' Descripción ', beneficios: [' Uno ', '', ' Dos '],
    precioMembresia: '2000', tipoPagos: '', tipoProducto: '', monedasId: 'COP',
    metodosPagoCodigos: ['CARD'], vigenciaAtribucionId: 'v1', reglaContableCodigo: '',
    renovacion: edicion.renovacionVacia(),
});

test('el servicio prepara el alta sin alterar el formulario ni convertir pesos dos veces', async () => {
    prepararRed({ ok: true });
    const form = formulario();
    const original = structuredClone(form);
    await servicio.crearConfiguracionMembresia(form);
    assert.deepEqual(form, original);
    const llamada = llamadasSerializadas()[0];
    assert.equal(llamada.a[1].method, 'POST');
    assert.deepEqual(llamada.a[1].body, {
        nombreMembresia: 'Plan', descripcion: 'Descripción', beneficios: ['Uno', 'Dos'],
        precioMembresia: 2000, tipoPagos: null, tipoProducto: null, monedasId: 'COP',
        metodosPagoCodigos: ['CARD'], vigenciaAtribucionId: 'v1', reglaContableCodigo: null,
        renovacion: { habilitada: false },
    });
});

test('la validación del servicio impide escribir altas incompletas', async () => {
    for (const patch of [{ nombreMembresia: ' ' }, { precioMembresia: '0' }, { monedasId: '' }, { vigenciaAtribucionId: '' }]) {
        prepararRed({});
        assert.throws(() => servicio.crearConfiguracionMembresia({ ...formulario(), ...patch }));
        assert.equal(llamadasSerializadas().length, 0);
    }
});

test('editar sin cambios no escribe; editar un campo envía solo ese cambio', async () => {
    const original = formulario();
    prepararRed({});
    assert.equal(await servicio.guardarEdicionMembresia('p1', original, original), false);
    assert.equal(llamadasSerializadas().length, 0);
    assert.equal(await servicio.guardarEdicionMembresia('p1', { ...original, descripcion: 'Nueva' }, original), true);
    assert.deepEqual(llamadasSerializadas()[0].a[1].body, { descripcion: 'Nueva' });
    prepararRed({});
    await assert.rejects(() => servicio.guardarEdicionMembresia('p1', { ...original, monedasId: '' }, original), /moneda/);
    assert.equal(llamadasSerializadas().length, 0);
});

test('comprar requiere correo, política única y sesión antes de llamar a la API', async () => {
    prepararRed({});
    const compra = { emailInvitado: '', pagoEfectivoRecibido: false };
    const aprobacion = { cargando: false, referidores: 1, politicas: 1 };
    await assert.rejects(() => servicio.crearCompraMembresia(compra, aprobacion), /email/);
    compra.emailInvitado = ' invitado@example.test ';
    await assert.rejects(() => servicio.crearCompraMembresia(compra, { ...aprobacion, politicas: 2 }), /política/);
    const previo = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
    try {
        await assert.rejects(() => servicio.crearCompraMembresia(compra, aprobacion), /sesión/);
        assert.equal(llamadasSerializadas().length, 0);
        globalThis.localStorage.getItem = () => 'sesion-prueba';
        await servicio.crearCompraMembresia(compra, aprobacion);
        assert.deepEqual(llamadasSerializadas()[0].a[1].body, { emailInvitado: 'invitado@example.test', pagoEfectivoRecibido: false });
        // El efectivo va a la ruta de administrador, nunca a la compra pública.
        prepararRed({});
        await servicio.crearCompraMembresia({ ...compra, pagoEfectivoRecibido: true }, aprobacion);
        const efectivo = llamadasSerializadas()[0].a;
        assert.equal(efectivo[0], '/api/membresia/seguridad/aprobacion-efectivo');
        assert.deepEqual(efectivo[1].body, { emailInvitado: 'invitado@example.test' });
    } finally {
        if (previo) Object.defineProperty(globalThis, 'localStorage', previo);
        else delete globalThis.localStorage;
    }
});

test('la sugerencia de renovación conserva la vigencia manual del usuario', () => {
    const tipos = [{ codigo: 'MENSUAL', duracionHoras: 720 }];
    const vacio = edicion.renovacionVacia();
    const sugerido = edicion.seleccionarTipoPagoRenovacion(vacio, 'MENSUAL', tipos);
    assert.equal(sugerido.duracionValor, '30');
    assert.equal(sugerido.duracionUnidad, 'DIAS');
    const manual = { ...vacio, duracionValor: '12', duracionUnidad: 'HORAS' };
    assert.equal(edicion.seleccionarTipoPagoRenovacion(manual, 'MENSUAL', tipos).duracionValor, '12');
    assert.equal(vacio.tipoPagos, '');
    assert.equal(edicion.duracionPagoEnHoras('2', 'DIAS'), 48);
    assert.equal(edicion.duracionPagoEnHoras('', 'HORAS'), null);
    assert.equal(edicion.duracionPagoEnHoras('inválido', 'DIAS'), null);
});

test('métodos legacy siguen visibles y se pueden alternar sin modificar la selección original', () => {
    const value = ['LEGACY'];
    const seleccion = edicion.seleccionMetodosPago([{ codigo: 'CARD', nombre: 'Tarjeta' }], value);
    assert.equal(seleccion.etiqueta, 'LEGACY (guardado)');
    assert.equal(seleccion.opcionesVisibles.length, 2);
    assert.deepEqual(edicion.alternarMetodoPago(value, 'LEGACY'), []);
    assert.deepEqual(edicion.alternarMetodoPago(value, 'CARD'), ['LEGACY', 'CARD']);
    assert.deepEqual(value, ['LEGACY']);
});

test('resumen y actualización de moneda preservan los otros estados', () => {
    const rows = [{ id: 'a', estadoMoneda: true, activosInventory: false, activoWompi: true }, { id: 'b', estadoMoneda: false, activosInventory: true, activoWompi: false }];
    assert.deepEqual(monedas.resumenMonedas(rows), { activas: 1, activasInventory: 1, activasWompi: 1 });
    const nuevas = monedas.actualizarEstadoMonedaEnLista(rows, 'a', 'activosInventory', true);
    assert.equal(nuevas[0].estadoMoneda, true);
    assert.equal(nuevas[0].activosInventory, true);
    assert.equal(rows[0].activosInventory, false);
    assert.equal(nuevas[1], rows[1]);
});

test('el buscador de comisiones depende del alcance del actor', async () => {
    for (const [actor, esperado] of [
        [{}, false], [{ tenantSuperAdminId: 'sa' }, true], [{ tenantGlobalId: 'tg' }, true],
        [{ tenantGlobalId: 'tg', tenantCorporativoId: 'tc' }, false],
    ]) {
        prepararRed({ data: { actor } });
        assert.equal(await comisiones.puedeBuscarComisiones(), esperado);
    }
});
