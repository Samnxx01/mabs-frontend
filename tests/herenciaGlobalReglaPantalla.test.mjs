import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarPantalla, prepararVentana } from './helpers/montarConRed.mjs';
import { montar } from './helpers/montarComponente.mjs';

const Pantalla = await cargarPantalla('src/app/presentation/pages/admin/HerenciaGlobalRegla.tsx');
const api = '/api/config/permisos/herencia-global';
const asignacion = { id: 'herencia', vistas: ['vista'], acciones: ['accion'] };
const catalogo = { tenantGlobal: 'tenant', reglaGlobal: { total: 1, referenciaId: 'regla' }, tenantAsignacion: asignacion,
  vistas: [{ id: 'vista', name: 'Vista', path: '/ruta' }], acciones: [{ id: 'accion', method: 'GET' }],
  usuarios: [{ id: 'usuario', correo: 'u@ejemplo.com', asignacion }] };

test('herencia conserva autoseleccion tenant unico y el cuerpo de guardado por tenant', async () => {
  prepararVentana();
  const escrituras = [];
  const m = montar(Pantalla, {}, { red: (url, opciones) => {
    if (url === `${api}/tenants`) return { data: [{ id: 'tenant', label: 'Tenant' }] };
    if (url === `${api}/catalogo?tenantGlobal=tenant`) return { data: catalogo };
    escrituras.push({ url, opciones });
    return { ok: true };
  } });
  await m.asentar();
  assert.equal(m.uno('Select').value, 'tenant');
  m.boton('Guardar herencia').onClick();
  await m.asentar();
  assert.equal(escrituras.length, 1);
  assert.deepEqual(escrituras[0], { url: api, opciones: { method: 'POST', useAuth: true,
    body: { tenantGlobal: 'tenant', alcance: 'TENANT', vistas: ['vista'], acciones: ['accion'] } } });
  m.desmontar();
});

test('herencia exige usuario en modo usuario y conserva usuarioId en el cuerpo', async () => {
  prepararVentana();
  let body;
  const m = montar(Pantalla, {}, { red: (url, opciones) => {
    if (url === `${api}/tenants`) return { data: [{ id: 'tenant', label: 'Tenant' }] };
    if (url === `${api}/catalogo?tenantGlobal=tenant`) return { data: catalogo };
    body = opciones.body;
    return { ok: true };
  } });
  await m.asentar();
  m.boton('Un usuario').onClick();
  await m.asentar();
  assert.equal(m.boton('Guardar herencia').disabled, true);
  m.buscar((n) => n.type === 'button' && n.key === 'usuario')[0].props.onClick();
  await m.asentar();
  m.boton('Guardar herencia').onClick();
  await m.asentar();
  assert.deepEqual(body, { tenantGlobal: 'tenant', alcance: 'USUARIO', usuarioId: 'usuario', vistas: ['vista'], acciones: ['accion'] });
  m.desmontar();
});
