import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro } from './helpers/montarHookPuro.mjs';

function montar() {
  const cambios = [], avisos = []; let recargas = 0;
  const hook = montarHookPuro(new URL('../src/app/hooks/productos/useEstadosVentaProducto.ts', import.meta.url),
    'useEstadosVentaProducto', { productoId: 'producto', onActualizado: async () => { recargas++; } }, {
      'react-toastify': { toast: { success: mensaje => avisos.push(mensaje), error: mensaje => avisos.push(mensaje) } },
      '@/app/realtime/useParametrizacionRealtime': { useParametrizacionRealtime() {} },
      '@/app/services/admin/productoEstadosVentaService': {
        consultarEstadosVentaProducto: async () => ({ relaciones: [{ id: 'relacion', estado: true }], imagenes: [
          { id: 'uno', nombre: 'uno.jpg', estado: false }, { id: 'dos', nombre: 'dos.jpg', estado: true },
        ] }),
        guardarEstadosVentaProducto: async cambio => { cambios.push(cambio); return { imagenesActualizadas: 1, relacionesActualizadas: 0 }; },
      },
    });
  hook.render(); return { ...hook, cambios, avisos, get recargas() { return recargas; } };
}

test('el control individual envia solo el id de esa imagen y refresca la vista', async () => {
  const h = montar(); await h.asentar();
  await h.render().cambiarImagen('uno', true);
  assert.equal(h.cambios.length, 1);
  assert.equal(h.cambios[0].productoIds[0], 'producto'); assert.equal(h.cambios[0].mediaIds[0], 'uno');
  assert.equal(h.cambios[0].estadoImagenes, true); assert.equal(h.cambios[0].estadoRelacion, undefined);
  assert.equal(h.recargas, 1); assert.ok(h.avisos.includes('Estados guardados.'));
});

test('el control de todas las imagenes omite mediaIds para abarcar todas las del producto', async () => {
  const h = montar(); await h.asentar();
  await h.render().cambiarTodasImagenes(false);
  assert.equal(h.cambios[0].mediaIds, undefined); assert.equal(h.cambios[0].estadoImagenes, false);
  assert.equal(h.cambios[0].estadoRelacion, undefined);
});

test('el control de relacion no envia ni modifica el estado de las imagenes', async () => {
  const h = montar(); await h.asentar();
  await h.render().cambiarRelacion(false);
  assert.equal(h.cambios[0].estadoRelacion, false); assert.equal(h.cambios[0].estadoImagenes, undefined);
});
