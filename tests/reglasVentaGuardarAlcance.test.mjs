import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro, cargarTsPuro } from './helpers/montarHookPuro.mjs';

const seleccion = cargarTsPuro(new URL('../src/app/services/seleccionAlcanceFormulario.ts', import.meta.url));
function montar() {
  const cambios = [], reglas = [], avisos = [];
  const capacidad = { puedeParametrizar: true, loading: false, error: '', tenantId: 'actual', opciones: [],
    preferencia: null, marcarSucio() {} };
  const hook = montarHookPuro(new URL('../src/app/presentation/pages/admin/components/hooks/useReglasVentasModal.ts', import.meta.url),
    'useReglasVentasModal', { open: true, onChanged() {} }, react => ({
      '../../hooks/useAjustarAlCambiar': cargarTsPuro(new URL('../src/app/presentation/pages/admin/hooks/useAjustarAlCambiar.ts', import.meta.url), { react }),
      '@/app/hooks/useGuardarAlcanceFormulario': cargarTsPuro(new URL('../src/app/hooks/useGuardarAlcanceFormulario.ts', import.meta.url), {
        react,
        'react-toastify': { toast: { success: msg => avisos.push(msg), warning: msg => avisos.push(msg), error: msg => avisos.push(msg) } },
        '@/app/services/alcanceFormularioService': { guardarAlcanceGuardado: async (...args) => { cambios.push(args); return { registrosEncontrados: 3, registrosActualizados: 3 }; } },
      }),
      'react-toastify': { toast: { success: msg => avisos.push(msg), error: msg => avisos.push(msg), info() {} } },
      '@/app/hooks/useTiposReglaVenta': { useTiposReglaVenta: () => ({ tipos: [{ codigo: 'PCT', estado: true }], loading: false, labelPorCodigo() {} }) },
      '@/app/hooks/useAlcanceFormulario': { useAlcanceFormulario: () => capacidad },
      '@/app/realtime/useParametrizacionRealtime': { useParametrizacionRealtime() {} },
      '@/app/services/seleccionAlcanceFormulario': seleccion,
      '@/app/services/alcanceFormularioService': { guardarAlcanceGuardado: async (...args) => cambios.push(args) },
      '@/app/services/reglasVentasService': { default: { listarAdmin: async () => [], crear: async payload => reglas.push(['crear', payload]),
        actualizar: async (codigo, payload) => { reglas.push(['actualizar', codigo, payload]); return { tenantId: payload.tenantPropietarioId }; } } },
    }));
  hook.render(); return { ...hook, cambios, reglas, avisos };
}

test('Guardar alcance persiste preferencias sin crear una regla con nombre vacio', async () => {
  const h = montar(); await h.asentar();
  assert.equal(h.render().form.nombre, '');
  h.render().cambiarAlcance({ tenantPropietarioId: 'nuevo', tenantIds: ['destino'] });
  await h.render().guardarSoloAlcance();
  assert.equal(h.reglas.length, 0); assert.equal(h.cambios.length, 1);
  assert.equal(h.cambios[0][0], 'reglas-ventas'); assert.equal(h.cambios[0][1].tenantPropietarioId, 'nuevo');
  assert.ok(h.avisos.some(mensaje => /Alcance.*guardado/.test(mensaje)));
});

test('al editar una regla el boton guarda solo propietario y destinatarios de esa regla', async () => {
  const h = montar(); await h.asentar();
  h.render().startEdit({ codigo: 'PCT', nombre: 'Porcentaje', tenantId: 'original', tipo: 'PCT', estado: true });
  h.render().cambiarAlcance({ tenantPropietarioId: 'nuevo', tenantIds: ['destino'] });
  await h.render().guardarSoloAlcance();
  assert.equal(h.cambios.length, 0); assert.equal(h.reglas.length, 1);
  const payload = h.reglas[0][2];
  assert.equal(payload.tenantId, 'original'); assert.equal(payload.tenantPropietarioId, 'nuevo');
  assert.equal(payload.nombre, undefined); assert.equal(payload.tipo, undefined);
});

test('una regla compartida de solo lectura no abre edicion ni permite eliminar desde el hook', async () => {
  const h = montar(); await h.asentar();
  const compartida = { codigo: 'COMPARTIDA', tenantId: 'otro', nombre: 'Compartida', editable: false };
  h.render().startEdit(compartida);
  assert.equal(h.render().editingCodigo, null);
  await h.render().handleDelete(compartida);
  assert.equal(h.reglas.length, 0);
});
