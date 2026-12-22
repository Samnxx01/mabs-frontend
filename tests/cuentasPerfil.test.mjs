import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, diferida, montar } from './helpers/montarConReact.mjs';

const modelo = cargar('src/app/application/perfil/cuentaBancaria.ts', {});
const respuesta = iud => ({ ok: true, cuentas: [{ iud }] });

function escenario() {
  const consultas = [];
  const errores = [];
  const guardado = diferida();
  const catalogo = async () => ({ ok: true });
  let recargar;
  const { useCuentaBancariaForm } = cargar('src/app/hooks/perfil/useCuentaBancariaForm.ts', {
    'react-toastify': { toast: { error: msg => errores.push(msg), success() {} } },
    '@/app/application/perfil/cuentaBancaria': { ...modelo },
    '@/app/services/perfil/cuentaBancariaFormUtils': { API_BASE_URL: '/api' },
    '@/app/realtime/usePerfilRealtime': { usePerfilRealtime: (_, fn) => { recargar = fn; } },
    '@/app/services/perfil/cuentaBancariaFormService': {
      getPerfilSeguridadTipoDocumentos: catalogo, getPerfilSeguridadListarTipoCuentaBancaria: catalogo,
      getPerfilSeguridadListarBancosCatalogo: catalogo, getApi: () => guardado.promise,
      getPerfilSeguridadCuentaBancaria() {
        const espera = diferida();
        consultas.push(espera);
        return espera.promise;
      },
    },
  });
  return { consultas, errores, guardado, recargar: () => recargar(), montar: () => montar(useCuentaBancariaForm, { token: 'a' }) };
}

test('un aviso en vivo prevalece sobre la primera carga que termina tarde', async () => {
  const e = escenario();
  const h = await e.montar();
  await h.actuar(() => { void e.recargar(); });
  await h.actuar(() => e.consultas[1].resolve(respuesta('reciente')));
  await h.actuar(() => e.consultas[0].resolve(respuesta('anterior')));
  assert.equal(h.actual.cuentas[0].iud, 'reciente');
  assert.equal(h.actual.loading, false);
  await h.desmontar();
});

test('al cambiar sesión se descartan cuenta, borrador y respuesta de una escritura anterior', async () => {
  const e = escenario();
  const h = await e.montar();
  await h.actuar(() => e.consultas[0].resolve(respuesta('anterior')));
  await h.actuar(() => h.actual.handleEdit(h.actual.cuentas[0]));
  await h.actuar(() => { void h.actual.handleSubmit(); });
  await h.actualizar({ token: 'b' });
  assert.equal(h.actual.cuentas.length, 0);
  assert.equal(h.actual.editingId, null);
  await h.actuar(() => e.guardado.resolve({ ok: true }));
  assert.equal(e.consultas.length, 2);
  await h.actuar(() => e.consultas[1].resolve(respuesta('actual')));
  assert.equal(h.actual.cuentas[0].iud, 'actual');
  await h.desmontar();
});

test('un error obsoleto no reemplaza el resultado activo ni genera un aviso', async () => {
  const e = escenario();
  const h = await e.montar();
  await h.actualizar({ token: 'b' });
  await h.actuar(() => e.consultas[1].resolve(respuesta('actual')));
  await h.actuar(() => e.consultas[0].reject(new Error('anterior')));
  assert.equal(h.actual.errorCuentas, false);
  assert.equal(e.errores.length, 0);
  await h.desmontar();
});

test('envía solo campos de la cuenta, preserva ceros y usa el catálogo seleccionado', () => {
  const datos = modelo.datosCuenta({ ...modelo.EMPTY_FORM, tenant: 'otro', numero_cuenta: ' 001 002 ', banco_ref: 'interno' },
    { nombre: 'Largo', nombreCorto: 'Corto', wompiBankId: '01' });
  assert.equal(datos.numero_cuenta, '001002');
  assert.equal(datos.banco, 'Corto');
  assert.equal(datos.banco_codigo, '01');
  assert.equal('tenant' in datos || 'banco_ref' in datos, false);
});
