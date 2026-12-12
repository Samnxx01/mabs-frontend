import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro, cargarTsPuro } from './helpers/montarHookPuro.mjs';
const { filtrarOpcionesPorTexto } = cargarTsPuro(new URL('../src/app/services/listas/filtrarOpcionesPorTexto.ts', import.meta.url));

test('busqueda de auditoria encuentra nombre, ruta e ID sin cambiar la identidad seleccionada', async () => {
  const catalogo = { vistas: [{ rutaId: 'ruta-123', nombre: 'Auditor\u00eda', path: '/admin/auditoria', formularios: [
    { configId: 'form-456', nombre: 'Historial de productos', formularioComponent: 'HistorialModal', slug: 'historial' },
  ], botonesRuta: [] }] };
  const h = montarHookPuro(new URL('../src/app/presentation/pages/admin/hooks/useAuditoriaCrudPage.ts', import.meta.url),
    'useAuditoriaCrudPage', {}, {
      '@/app/services/auditoriaCrudService': { default: { catalogoFormularios: async () => catalogo } },
      '@/app/realtime/dataRealtime': { AUDITORIA_CRUD_BROWSER_EVENT: 'audit' },
      './auditoriaCrudPageTipos': { VACIA: {} },
      './useAjustarAlCambiar': { useAjustarAlCambiar() {} },
    }, { window: { addEventListener() {}, removeEventListener() {} } }, () => undefined);
  h.render(); await h.asentar();
  for (const texto of ['AUDITORIA', '/admin', 'ruta-123']) {
    assert.equal(filtrarOpcionesPorTexto(h.render().opcionesVista, texto)[0].value, 'ruta-123');
  }
  h.render().setRutaId('ruta-123');
  const opciones = h.render().opcionesFormulario;
  for (const texto of ['productos', 'historialmodal', 'form-456']) {
    assert.equal(filtrarOpcionesPorTexto(opciones, texto)[0].value, 'form-456');
  }
  assert.equal(filtrarOpcionesPorTexto(opciones, 'inexistente').length, 0);
  assert.equal(filtrarOpcionesPorTexto(h.render().opcionesAccion, 'todas las')[0].value, 'TODAS');
  h.desmontar();
});
