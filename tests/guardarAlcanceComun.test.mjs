import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro } from './helpers/montarHookPuro.mjs';

const capacidad = { puedeParametrizar: true, loading: false, error: '', tenantId: 'propietario', marcarSucio() {} };
function montar(extra = {}, persistir = async () => {}) {
  const llamadas = [], avisos = [], advertencias = [];
  const h = montarHookPuro(new URL('../src/app/hooks/useGuardarAlcanceFormulario.ts', import.meta.url),
    'useGuardarAlcanceFormulario', { formulario: 'reglas-ventas', capacidad, valores: { tenantIds: ['destino'], nombre: '', tipo: '' }, ...extra }, {
      'react-toastify': { toast: { success: mensaje => avisos.push(mensaje), warning: mensaje => { advertencias.push(mensaje); avisos.push(mensaje); }, error: mensaje => avisos.push(mensaje) } },
      '@/app/services/alcanceFormularioService': { guardarAlcanceGuardado: async (...args) => { llamadas.push(args); return persistir(...args); } },
    });
  h.render(); return { ...h, llamadas, avisos, advertencias };
}

test('todos los formularios incorporados guardan alcance sin validar o enviar sus campos de negocio', async () => {
  for (const formulario of ['reglas-ventas', 'tipos-regla-venta', 'reglas-contables', 'ambitos-regla-contable']) {
    const h = montar({ formulario });
    await h.render().guardarAlcance();
    assert.equal(h.llamadas.length, 1); assert.equal(h.llamadas[0][0], formulario);
    const payload = h.llamadas[0][1];
    assert.equal(payload.tenantPropietarioId, 'propietario'); assert.equal(payload.tenantIds[0], 'destino');
    assert.equal(payload.nombre, undefined); assert.equal(payload.tipo, undefined);
  }
});

test('un registro existente usa su operacion propia y no modifica las preferencias del formulario', async () => {
  const registros = [], h = montar({ guardarRegistro: async campos => registros.push(campos) });
  await h.render().guardarAlcance();
  assert.equal(h.llamadas.length, 0); assert.equal(registros.length, 1);
});

test('doble clic no duplica el guardado del alcance', async () => {
  let resolver; const pendiente = new Promise(resolve => { resolver = resolve; });
  const h = montar({}, () => pendiente), estado = h.render();
  const primero = estado.guardarAlcance(); await estado.guardarAlcance();
  assert.equal(h.llamadas.length, 1); resolver(); await primero;
});

test('sin capacidad o con lectura fallida no escribe alcance', async () => {
  for (const cambio of [{ puedeParametrizar: false }, { error: 'No se pudo leer' }, { loading: true }]) {
    const h = montar({ capacidad: { ...capacidad, ...cambio } });
    await h.render().guardarAlcance(); assert.equal(h.llamadas.length, 0);
  }
});

test('el aviso confirma el numero de registros existentes informado por el servidor', async () => {
  const h = montar({}, async () => ({ registrosEncontrados: 7, registrosActualizados: 5 }));
  await h.render().guardarAlcance();
  assert.ok(h.avisos.some(mensaje => mensaje.includes('7 registros existentes')));
});

test('respuesta antigua sin conteo no se presenta como cero registros existentes', async () => {
  const h = montar({}, async () => ({ tenantId: 'propietario', tenantIds: ['destino'] }));
  await h.render().guardarAlcance();
  assert.equal(h.advertencias.length, 1); assert.match(h.advertencias[0], /API/);
  assert.equal(h.avisos.some(mensaje => mensaje.includes('0 registros existentes')), false);
});

test('cero real se advierte con namespace del servidor, sin confirmar registros compartidos', async () => {
  const h = montar({}, async () => ({ registrosEncontrados: 0, registrosActualizados: 0,
    diagnostico: { propietariosEvaluados: ['propietario'], origenDatos: { baseDatos: 'base-prueba', coleccion: 'reglaventas' } } }));
  await h.render().guardarAlcance();
  assert.equal(h.advertencias.length, 1); assert.match(h.advertencias[0], /base-prueba.reglaventas/);
  assert.match(h.advertencias[0], /No se encontraron/);
});
