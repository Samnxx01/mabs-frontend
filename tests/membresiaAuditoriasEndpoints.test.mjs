// Contrato de los services de auditorias, webhook de correo, tableros y red de membresia con el backend (red SIMULADA).
// Los endpoints de bypass de membresia y el webhook de Brevo no tienen consumo en el frontend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const dir = 'src/app/services/';
const correo = await cargarServicio(dir + 'admin/auditoriaCorreoActivacionDialogService.ts');
const pagos = await cargarServicio(dir + 'admin/auditoriaPagosMembresiaDialogService.ts');
const brevo = await cargarServicio(dir + 'admin/configWebhookBrevoPanelService.ts');
const kpiGlobal = await cargarServicio(dir + 'admin/kPIGlobalService.ts');
const kpiUsuario = await cargarServicio(dir + 'admin/kPIUsuarioMembresiaService.ts');
const vouchers = await cargarServicio(dir + 'admin/vouchersRedMembresiaService.ts');
const arbol = await cargarServicio(dir + 'admin/arbolReferidosVouchersService.ts');
const panel = await cargarServicio(dir + 'membresia/membershipDashboardService.ts');

const M = '/api/membresia/seguridad';
const CFG = `${M}/parametrizacion/webhook-brevo`;
const AC = `${M}/auditoria/correo-activacion`;
const LECTURA = [401, 403, 429, 500];
const CORREO = [400, 401, 403, 404, 409, 423, 429, 500, 502, 503];

const CASOS = [
  [correo, 'getApi', [new URLSearchParams('pagina=1')], 'GET', `${AC}?pagina=1`, undefined, LECTURA],
  [correo, 'patchCorreo', ['id1', 'a@ficticio.test', true], 'PATCH', `${AC}/id1/correo`, { correo: 'a@ficticio.test', reenviar: true }, CORREO],
  [correo, 'postReenviar', ['id1'], 'POST', `${AC}/id1/reenviar`, undefined, CORREO],
  [pagos, 'getApi', [new URLSearchParams('pagina=1&limite=15')], 'GET', `${M}/auditoria/pagos?pagina=1&limite=15`, undefined, [400, ...LECTURA]],
  [brevo, 'getApi', [], 'GET', CFG, undefined, LECTURA],
  [brevo, 'putApi', [true, ['delivered'], '10', 'N', false, '', ''], 'PUT', CFG,
    { habilitado: true, eventosActivos: ['delivered'], maxEventosTraza: 10, remitenteNombre: 'N', remitenteForzar: false, replyToEmail: '', replyToNombre: '' }, [400, 401, 403, 423, 429, 500, 503]],
  [brevo, 'postRegenerarToken', [], 'POST', `${CFG}/regenerar-token`, undefined, [401, 403, 423, 429, 500, 503]],
  [kpiGlobal, 'getMembresiaSeguridadListarMembresiaUsuario', [], 'GET', `${M}/listar/membresia/usuario`, undefined, LECTURA],
  [kpiUsuario, 'getMembresiaSeguridadListarMembresia', [], 'GET', `${M}/listar/membresia`, undefined, LECTURA],
  [vouchers, 'getMembresiaSeguridadFacturasMiRed', [], 'GET', `${M}/facturas/mi-red?pagina=1&limite=100`, undefined, LECTURA],
  [arbol, 'getMembresiaSeguridadReferidosMiRed', [], 'GET', `${M}/referidos/mi-red?pagina=1&limite=10`, undefined, LECTURA],
  [panel, 'getReferidoListarMiMembresia', [], 'GET', '/api/referido/listarMiMembresia', undefined, LECTURA],
  [panel, 'postReferidoMembresiasEnviarRenovacion', [{ relacionId: 'r 1' }], 'POST', '/api/referido/membresias/r%201/enviar-renovacion', undefined, [400, 401, 403, 404, 409, 429, 500, 502, 503]],
];

for (const [servicio, fn, args, metodo, url, body, statuses] of CASOS) {
  const nombre = `${fn} ${metodo} ${url}`;
  test(`${nombre}: peticion y respuesta`, async () => {
    const respuesta = { success: true };
    prepararRed(respuesta);
    assert.equal(await servicio[fn](...args), respuesta);
    const [llamada, ...otras] = llamadasSerializadas();
    assert.equal(otras.length, 0);
    assert.equal(llamada.a[0], url);
    assert.equal(llamada.a[1].method, metodo);
    assert.deepEqual(llamada.a[1].body, body);
  });
  test(`${nombre}: propaga ${statuses.join(', ')} y fallo de red`, async () => {
    for (const status of [...statuses, 0]) {
      const fallo = Object.assign(new Error(`status ${status}`), { status: status || undefined });
      prepararRed({});
      globalThis.__error = fallo;
      try { await assert.rejects(async () => servicio[fn](...args), (e) => e === fallo); } finally { globalThis.__error = null; }
    }
  });
}
