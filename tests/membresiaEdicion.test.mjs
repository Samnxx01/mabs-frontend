import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { resolve } from 'node:path';
const load = async path => {
  const result = buildSync({ entryPoints: [resolve(path)], bundle: true, write: false, platform: 'node', format: 'esm', alias: { '@': resolve('src') }, logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
};
const { formularioMembresia, cambiosMembresia, opcionesConValorGuardado } = await load('src/app/services/admin/membresiaEdicionService.ts');
const { normalizeMembresiaPrecioFromApi } = await load('src/app/services/admin/parametrizacionMembresiaApi.ts');
const raw = {
  iud: 'plan-publico', nombreMembresia: 'Plan completo', descripcion: 'Descripcion existente', beneficios: ['Beneficio propio'],
  precioMembresia: 200000, tipoPagos: 'Mensual', tipoProducto: 'MEMBRESIA', metodoPagoCodigo: 'CARD', metodosPagoCodigos: [],
  monedasId: { iud: 'moneda-publica', monedas: 'COP' }, vigenciaAtribucionId: { iud: 'vigencia-publica', nombre: 'Vigencia anterior', estado: false },
  reglaContableId: { iud: 'regla-publica', codigo: 'IVA_19', nombre: 'IVA existente', estado: false }, esPrecioDefault: true,
};
test('recupera relaciones, metodos legacy y beneficios con y sin sincronizacion', () => {
  for (const synced of [true, false]) {
    const row = normalizeMembresiaPrecioFromApi({ ...raw, esPrecioDefault: synced });
    const form = formularioMembresia(row);
    assert.equal(row.esPrecioDefault, synced);
    assert.equal(form.vigenciaAtribucionId, 'vigencia-publica');
    assert.equal(form.monedasId, 'moneda-publica');
    assert.equal(form.reglaContableCodigo, 'IVA_19');
    assert.deepEqual(form.metodosPagoCodigos, ['CARD']);
    assert.deepEqual(form.beneficios, ['Beneficio propio']);
    assert.equal(form.precioMembresia, '2000');
    assert.deepEqual(cambiosMembresia(form, form), {});
    assert.deepEqual(cambiosMembresia({ ...form, descripcion: 'Nueva' }, form), { descripcion: 'Nueva' });
  }
});
test('el selector reconoce codigo/nombre y conserva valores ausentes del catalogo', () => {
  const opciones = [{ value: 'Mensual', label: 'Mensual', aliases: ['MENSUAL'] }];
  assert.equal(opcionesConValorGuardado(opciones, 'MENSUAL').value, 'Mensual');
  const selected = opcionesConValorGuardado([], 'guardado', 'Vigencia anterior');
  assert.equal(selected.value, 'guardado');
  assert.equal(selected.options[0].label, 'Vigencia anterior (guardado)');
  assert.deepEqual(opcionesConValorGuardado([], ''), { value: '', options: [] });
});
test('un plan legacy sin relaciones no recibe cambios implicitos al editar beneficios', () => {
  const row = normalizeMembresiaPrecioFromApi({ iud: 'legacy', precioMembresia: 10000, tipoPagoCodigo: 'ANUAL', beneficios: [] });
  const form = formularioMembresia(row);
  assert.equal(form.tipoPagos, 'ANUAL');
  assert.deepEqual(form.beneficios, []);
  assert.deepEqual(cambiosMembresia({ ...form, beneficios: ['Nuevo'] }, form), { beneficios: ['Nuevo'] });
});

const { normalizeMembresiaPlanFromApi } = await load('src/app/utils/membershipPlanUtils.ts');
test('carga la tarifa hija en pesos y envia solo sus cambios en la edicion', () => {
  const row = normalizeMembresiaPrecioFromApi({ ...raw, renovacion: { habilitada: true, precioMembresia: 500000, tipoPagos: 'MENSUAL', tipoPagoCodigo: 'MENSUAL', duracionVigenciaHoras: 720, reglaContableCodigo: 'IVA', generaComisiones: true } });
  const form = formularioMembresia(row);
  assert.equal(form.precioMembresia, '2000');
  assert.equal(form.renovacion.precioMembresia, '5000');
  assert.deepEqual(cambiosMembresia(form, form), {});
  const changes = cambiosMembresia({ ...form, renovacion: { ...form.renovacion, precioMembresia: '7000' } }, form);
  assert.deepEqual(Object.keys(changes), ['renovacion']);
  assert.equal(changes.renovacion.precioMembresia, 7000);
  assert.equal(changes.renovacion.tipoPagos, 'MENSUAL');
  assert.deepEqual(cambiosMembresia({ ...form, renovacion: { ...form.renovacion, habilitada: false } }, form), { renovacion: { habilitada: false } });
});
test('el checkout conserva identidad y cotizacion de renovacion y convierte centavos una sola vez', () => {
  const plan = normalizeMembresiaPlanFromApi({ iud: 'original', nombreMembresia: 'Plan - Renovacion', precioMembresia: 500000, tipoPagos: 'MENSUAL', esRenovacion: true, correoRenovacion: 'titular@example.com', membresiaOrigenId: 'miembro-original', cotizacionRenovacion: 'version-tarifa' });
  assert.equal(plan.id, 'original'); assert.equal(plan.precioMembresia, 5000);
  assert.equal(plan.esRenovacion, true); assert.equal(plan.membresiaOrigenId, 'miembro-original');
  assert.equal(plan.correoRenovacion, 'titular@example.com'); assert.equal(plan.cotizacionRenovacion, 'version-tarifa');
});

const { vigenciaDesdeHoras, horasDeVigencia, opcionesVigenciaRenovacion, textoDuracion, renovacionVacia } = await load('src/app/services/admin/membresiaEdicionService.ts');

test('la vigencia de renovacion sale del catalogo y admite minutos', () => {
  const catalogo = [
    { id: 'v24', nombre: 'Evento', tipo: 'CON_LIMITE', valor: 24, unidad: 'HORAS' },
    { id: 'v5', nombre: 'Limites', tipo: 'CON_LIMITE', valor: 5, unidad: 'MINUTOS' },
    { id: 'libre', nombre: 'Sin limite', tipo: 'SIN_LIMITE', valor: null, unidad: null },
  ];
  const form = renovacionVacia();
  const vacia = opcionesVigenciaRenovacion(catalogo, form);
  assert.equal(vacia.value, '');
  assert.deepEqual(vacia.options.map(o => o.value), ['v24', 'v5']);
  // Lo guardado en horas vuelve a encontrar su entrada del catalogo.
  const guardada = { ...form, ...vigenciaDesdeHoras(horasDeVigencia('5', 'MINUTOS')) };
  assert.deepEqual([guardada.duracionValor, guardada.duracionUnidad], ['5', 'MINUTOS']);
  assert.equal(opcionesVigenciaRenovacion(catalogo, guardada).value, 'v5');
  assert.equal(opcionesVigenciaRenovacion(catalogo, { ...form, ...vigenciaDesdeHoras(24) }).value, 'v24');
  // Una vigencia que no esta en el catalogo se conserva.
  const fuera = opcionesVigenciaRenovacion(catalogo, { ...form, ...vigenciaDesdeHoras(720) });
  assert.equal(fuera.value, 'fuera-del-catalogo');
  assert.equal(fuera.options.at(-1).label, '30 días (fuera del catálogo)');
  assert.equal(textoDuracion(1 / 60), '1 minuto');
});

const { duracionPagoEnHoras, valorDuracionPago, unidadDuracionPago } = await load('src/app/services/admin/membresiaEdicionService.ts');

test('el tipo de pago admite minutos sin mostrar fracciones de hora', () => {
  const horas = duracionPagoEnHoras('5', 'MINUTOS');
  assert.equal(horas, 5 / 60);
  assert.equal(unidadDuracionPago(horas), 'MINUTOS');
  assert.equal(valorDuracionPago(horas, 'MINUTOS'), '5');
  assert.equal(duracionPagoEnHoras('', 'MINUTOS'), null);
  assert.equal(duracionPagoEnHoras('2', 'DIAS'), 48);
});

test('la tarifa de renovacion carga y envia la vigencia del enlace', () => {
  const row = normalizeMembresiaPrecioFromApi({ ...raw, renovacion: { habilitada: true, precioMembresia: 500000, tipoPagos: 'MENSUAL', duracionVigenciaHoras: 720, vigenciaEnlaceId: 'vigencia-publica-enlace' } });
  const form = formularioMembresia(row);
  assert.equal(form.renovacion.vigenciaEnlaceId, 'vigencia-publica-enlace');
  const cambios = cambiosMembresia({ ...form, renovacion: { ...form.renovacion, vigenciaEnlaceId: 'otra-vigencia' } }, form);
  assert.equal(cambios.renovacion.vigenciaEnlaceId, 'otra-vigencia');
});
