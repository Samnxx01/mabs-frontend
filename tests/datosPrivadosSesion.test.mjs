// Borradores y datos de compra guardados en el navegador no pasan de un usuario a otro. Todo está simulado.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { build } from 'esbuild';

const almacen = () => {
  const datos = new Map();
  return {
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  };
};
globalThis.localStorage = almacen();
globalThis.sessionStorage = almacen();
globalThis.window = { sessionStorage: globalThis.sessionStorage, localStorage: globalThis.localStorage };

const src = path.join(process.cwd(), 'src');
const salida = await build({
  stdin: {
    contents: `
      export * from '@/app/presentation/pages/admin/hooks/crearRutaTipos';
      export { clearDatosPrivadosCheckout } from '@/app/utils/checkoutSessionCache';
      export * from '@/app/utils/billingStorageKey';
    `,
    resolveDir: src,
    loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@': src }, logLevel: 'silent',
});
const m = await import(`data:text/javascript;base64,${Buffer.from(salida.outputFiles[0].text).toString('base64')}`);

const entrar = (id) => localStorage.setItem('user', JSON.stringify({ _id: id }));

test('el borrador de crear ruta solo lo ve su autor', () => {
  entrar('a');
  m.guardarBorrador('t', { form: { ...m.vacio(), name: 'de a' }, pathManual: false });
  entrar('b');
  assert.equal(m.leerBorrador('t'), null);
  entrar('a');
  assert.equal(m.leerBorrador('t').form.name, 'de a');
});

test('al salir el usuario se borran facturación y carrito de pago', () => {
  const claves = [m.PROGRESO_FACTURACION_KEY, m.DATOS_FACTURACION_INVITADO_KEY, 'mabs_checkout_confirmacion_v1', 'mabs_checkout_carrito_pago_id'];
  claves.forEach((k) => sessionStorage.setItem(k, '{}'));
  m.clearDatosPrivadosCheckout();
  claves.forEach((k) => assert.equal(sessionStorage.getItem(k), null, k));
});
