import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar, montar, espia, diferida } from './helpers/montarConReact.mjs';

function caso() {
  const certificado = { referencia: 'anterior.p12', archivo: '********', clave: '********', vence: '2099-01-01', huella: 'anterior', configurado: true };
  const form = { certificado, resoluciones: [], emisor: {}, software: {} };
  const guardarConfigDian = espia(async () => ({ ...form, version: 2 }));
  const consulta = { data: { form, existe: true }, recargar: espia(async () => {}), cargando: false };
  class ErrorCompras extends Error { constructor(m, datos = {}) { super(m); Object.assign(this, datos); } }
  const { useDianConfig } = cargar('src/app/hooks/compras/useDianConfig.ts', {
    '@/app/services/compras/dianConfigService': { crearConfigVacia: () => form, guardarConfigDian, validarConfigLocal: () => [], crearResolucionVacia: () => ({}) },
    '@/app/services/compras/erroresComprasService': { ErrorCompras, traducirErrorCompras: (e) => e },
    '@/app/stores/comprasCacheStore': { CLAVES_COMPRAS: {}, comprasCacheStore: { invalidar() {} } },
    '@/app/hooks/compras/useConsultaCache': { useConsultaCache: () => consulta },
  });
  return { guardarConfigDian, montar: () => montar(() => useDianConfig(), {}) };
}
test('archivo P12 se convierte sin red; rechaza extensión, vacío y tamaño', async () => {
  const { leerCertificadoDian } = cargar('src/app/services/compras/certificadoDianArchivo.ts');
  assert.deepEqual(await leerCertificadoDian(new File([new Uint8Array([1, 2, 3])], 'certificado.p12')), { referencia: 'certificado.p12', archivo: 'AQID' });
  for (const f of [new File(['x'], 'no.txt'), new File([], 'vacio.p12'), new File([new Uint8Array(1024 * 1024 + 1)], 'grande.p12')]) await assert.rejects(leerCertificadoDian(f));
});
test('seleccionar archivo requiere contraseña y envía archivo más contraseña al guardar', async () => {
  const c = caso(), h = await c.montar();
  await h.actuar(() => h.actual.cargarCertificado(new File(['prueba'], 'nuevo.p12')));
  assert.equal(h.actual.archivoSeleccionado, 'nuevo.p12'); assert.equal(h.actual.form.certificado.clave, '');
  await h.actuar(() => h.actual.guardar()); assert.equal(c.guardarConfigDian.llamadas.length, 0);
  await h.actuar(() => h.actual.editar((f) => ({ ...f, certificado: { ...f.certificado, clave: 'clave-ficticia' } })));
  await h.actuar(() => h.actual.guardar());
  assert.equal(c.guardarConfigDian.llamadas[0][0].certificado.archivo, btoa('prueba'));
  assert.equal(c.guardarConfigDian.llamadas[0][0].certificado.clave, 'clave-ficticia');
  assert.equal(h.actual.archivoSeleccionado, ''); assert.equal(h.actual.form.certificado.archivo, '********');
  await h.desmontar();
});
test('cancelar reemplazo conserva el certificado anterior y descarta una lectura tardía', async () => {
  const c = caso(), h = await c.montar(), pendiente = diferida();
  await h.actuar(() => { void h.actual.cargarCertificado({ name: 'tardio.p12', size: 3, arrayBuffer: () => pendiente.promise }); });
  assert.equal(h.actual.leyendoCertificado, true);
  await h.actuar(() => h.actual.guardar()); assert.equal(c.guardarConfigDian.llamadas.length, 0);
  await h.actuar(() => h.actual.cancelarCertificado());
  await h.actuar(() => pendiente.resolve(new Uint8Array([1, 2, 3]).buffer));
  assert.equal(h.actual.form.certificado.referencia, 'anterior.p12'); assert.equal(h.actual.form.certificado.archivo, '********');
  assert.equal(h.actual.archivoSeleccionado, ''); assert.equal(h.actual.leyendoCertificado, false); await h.desmontar();
});
test('archivo inválido no sustituye el certificado configurado', async () => {
  const c = caso(), h = await c.montar();
  await h.actuar(() => h.actual.cargarCertificado(new File(['x'], 'invalido.txt')));
  assert.ok(h.actual.error); assert.equal(h.actual.form.certificado.referencia, 'anterior.p12'); await h.desmontar();
});
test('vista tiene selector separado de la contraseña y ayuda; lectura y negocio quedan fuera de la vista', () => {
  const s = readFileSync('src/app/presentation/components/compras/ConfigDianFormView.tsx', 'utf8');
  assert.match(s, /type="file"[^>]*accept="\.p12,\.pfx/); assert.match(s, /Clave del certificado/); assert.match(s, /ayuda-certificado-dian/);
  assert.doesNotMatch(s, /arrayBuffer\(|btoa\(|fetch\(/);
});
