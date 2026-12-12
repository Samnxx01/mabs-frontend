// Notificaciones, hooks, contratos y cache reales; HTTP/React/temporizadores solo simulados.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';
await import('./helpers/activarSandboxServicios.mjs');
const { getJerarquiaUsuarios, invalidarCacheJerarquiaUsuarios, createUsuarioGlobal, createUsuarioCorporativo, createUsuarioSuperAdmin } = await import('../src/app/services/tenantUsuariosService.ts');
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
const resultado = { msg: 'Cuenta creada; correo no enviado.', usuario: { iud: 'usuario' }, correoEnvio: { estado: 'fallido', tipo: 'verificacion' } };
function notificaciones() {
  const avisos = [];
  const toast = Object.fromEntries(['warning', 'success', 'error'].map(tipo => [tipo, msg => avisos.push([tipo, msg])]));
  const modulo = cargarTsPuro(new URL('../src/app/services/acceso/resultadoCorreo.ts', import.meta.url), { 'react-toastify': { toast } });
  return { avisos, toast, modulo };
}
function alta({ crear = async () => resultado, despues = async () => {} } = {}) {
  const n = notificaciones(); const posts = [];
  const h = montarHookPuro(new URL('../src/app/hooks/acceso/useAltaUsuarioTenant.ts', import.meta.url), 'useAltaUsuarioTenant', {
    crear: data => { posts.push(data); return crear(data); }, despues, mensaje: 'Cuenta creada', scopeKey: 'cuenta-a',
  }, { '@/app/services/acceso/resultadoCorreo': n.modulo });
  h.render(); return { ...h, ...n, posts };
}
test('contrato nuevo y legacy distinguen advertencia, enviado y no requerido sin filtrar datos del usuario', () => {
  const h = notificaciones();
  for (const value of [resultado, { correoVerificacionEnviado: false }]) h.modulo.notificarResultadoAlta(value, 'Exito');
  h.modulo.notificarResultadoAlta({ correoEnvio: { estado: 'no_requerido', tipo: 'verificacion' } }, 'Cuenta pre-verificada');
  h.modulo.notificarResultadoAlta({ correoEnvio: { estado: 'enviado', tipo: 'bienvenida' }, msg: 'Creado' }, 'Exito');
  assert.deepEqual(h.avisos.map(x => x[0]), ['warning', 'warning', 'success', 'success']);
  assert.equal(h.avisos[0][1], resultado.msg); assert.equal(h.avisos[2][1], 'Cuenta pre-verificada');
});
test('doble alta comparte una Promise, un POST, una notificacion y un refresco', async () => {
  const request = diferida(); let refresh = 0;
  const h = alta({ crear: () => request.promise, despues: async () => { refresh++; } });
  const p = h.render().ejecutar({ correo: 'simulado' }); const doble = h.render().ejecutar({ correo: 'simulado' });
  assert.equal(p, doble); await h.asentar(); assert.equal(h.posts.length, 1); assert.equal(h.render().cargando, true);
  request.resolve(resultado); assert.equal(await p, resultado); assert.equal(refresh, 1);
  assert.deepEqual(h.avisos, [['warning', resultado.msg]]); assert.equal(h.render().cargando, false);
});
test('fallo de red o throw sincrono libera alta para reintentar y conserva error recuperable', async () => {
  for (const sync of [true, false]) {
    let fail = true; const h = alta({ crear: () => { if (fail) { if (sync) throw new Error('fallo'); return Promise.reject(new Error('fallo')); } return Promise.resolve(resultado); } });
    await assert.rejects(h.render().ejecutar({}), /fallo/); assert.equal(h.render().cargando, false); assert.equal(h.render().error.message, 'fallo');
    fail = false; await h.render().ejecutar({}); assert.equal(h.posts.length, 2); assert.equal(h.avisos.length, 1);
  }
});
test('fallo del refresco no rechaza un alta confirmada ni repite la escritura', async () => {
  const h = alta({ despues: async () => { throw new Error('GET fallo'); } });
  assert.equal(await h.render().ejecutar({}), resultado); assert.equal(h.posts.length, 1); assert.equal(h.avisos[0][0], 'warning');
});
test('desmontaje o cambio de identidad suprime notificacion, GET y cierre del modal anterior', async () => {
  for (const desmontar of [true, false]) {
    const request = diferida(); let refresh = 0;
    const h = alta({ crear: () => request.promise, despues: async () => { refresh++; } });
    const viejo = h.render(); const p = viejo.ejecutar({}); await h.asentar();
    if (desmontar) h.desmontar(); else { h.render({ scopeKey: 'b' }); h.render({ scopeKey: 'cuenta-a' }); }
    request.resolve(resultado); assert.equal(await p, undefined); assert.equal(refresh, 0); assert.equal(h.avisos.length, 0);
    assert.equal(await viejo.ejecutar({}), undefined); assert.equal(h.posts.length, 1);
  }
});
test('composicion de useTenantUsuarios usa guardias reales para las tres altas y jerarquia por identidad', async () => {
  const n = notificaciones(), old = diferida(); let auth = { token: 'jwt', user: { _id: 'a', auth: { tenantScope: { tenantSuperAdminId: 'sa-a' } } } };
  const posts = [], reads = []; let count = 0;
  const h = montarHookPuro(new URL('../src/app/hooks/useTenantUsuarios.ts', import.meta.url), 'useTenantUsuarios', {}, react => ({
    '@/app/providers/AuthProvider': { useAuth: () => auth }, '@/app/realtime/useGobernanzaRealtime': { useGobernanzaRealtime() {} },
    '@/app/hooks/acceso/useAltaUsuarioTenant': cargarTsPuro(new URL('../src/app/hooks/acceso/useAltaUsuarioTenant.ts', import.meta.url), { react, '@/app/services/acceso/resultadoCorreo': n.modulo }),
    '../services/tenantUsuariosService': {
      getJerarquiaUsuarios: async () => { reads.push(auth.user._id); return ++count === 1 ? old.promise : { scope: auth.user._id }; },
      invalidarCacheJerarquiaUsuarios() {},
      ...Object.fromEntries(['createUsuarioGlobal', 'createUsuarioCorporativo', 'createUsuarioSuperAdmin'].map(name => [name, async (...args) => { posts.push([name, args]); return resultado; }])),
    },
  }));
  h.render(); auth = { ...auth, user: { _id: 'b', auth: { tenantScope: { tenantSuperAdminId: 'sa-b' } } } };
  assert.equal(h.render().jerarquia, null); await h.asentar(); old.resolve({ scope: 'a' }); await h.asentar();
  assert.equal(h.render().jerarquia.scope, 'b');
  for (const key of ['crearUsuarioGlobal', 'crearUsuarioCorporativo', 'crearUsuarioSuperAdmin']) await h.render()[key]({ correo: 'simulado' });
  assert.equal(posts.length, 3); assert.equal(n.avisos.length, 3); assert.equal(posts[2][1][1].useAuth, true);
  assert.ok(reads.length >= 5);
});
test('cache real no se repuebla con un GET invalidado ni deja que el refresh antiguo pise el nuevo', async () => {
  invalidarCacheJerarquiaUsuarios(); const old = diferida(), fresh = diferida(); globalThis.__calls = []; globalThis.__resp = old.promise;
  const p1 = getJerarquiaUsuarios({ forceRefresh: true }); invalidarCacheJerarquiaUsuarios();
  globalThis.__resp = fresh.promise; const p2 = getJerarquiaUsuarios({ forceRefresh: true });
  fresh.resolve({ scope: 'TENANT_GLOBAL', superAdmins: [], tenantsGlobales: [] }); await p2;
  old.resolve({ scope: 'SUPER_ADMIN', superAdmins: [], tenantsGlobales: [] }); await p1;
  const cached = await getJerarquiaUsuarios(); assert.equal(cached.scope, 'TENANT_GLOBAL'); assert.equal(globalThis.__calls.length, 2);
  invalidarCacheJerarquiaUsuarios(); delete globalThis.__resp; delete globalThis.__calls;
});
test('los tres Services de alta preservan metadata de correo y las opciones de autenticacion SuperAdmin', async () => {
  globalThis.__calls = []; globalThis.__resp = resultado;
  for (const create of [createUsuarioGlobal, createUsuarioCorporativo]) assert.equal(await create({ correo: 'simulado' }), resultado);
  assert.equal(await createUsuarioSuperAdmin({ correo: 'simulado' }, { useAuth: false }), resultado);
  assert.equal(await createUsuarioSuperAdmin({ correo: 'simulado' }, { useAuth: true }), resultado);
  assert.deepEqual(globalThis.__calls.map(x => [x.a[0], x.a[1].method, x.a[1].useAuth]), [
    ['/api/registro/usuario/global', 'POST', undefined], ['/api/registro/usuario/corporativo', 'POST', undefined],
    ['/api/registro/usuario/superadmin', 'POST', false], ['/api/registro/usuario/superadmin', 'POST', true],
  ]);
  delete globalThis.__resp; delete globalThis.__calls;
});
const corporativo = cargarTsPuro(new URL('../src/app/services/acceso/altaCorporativa.ts', import.meta.url));
const tiposCorp = cargarTsPuro(new URL('../src/app/types/acceso/altaCorporativa.ts', import.meta.url));
test('payload corporativo genera objetos exigidos, no inventa fechas y respeta estudios no requeridos', () => {
  const base = { ...tiposCorp.FORMULARIO_CORPORATIVO_VACIO, nombre: 'Persona', tipoContrato: 'INDEFINIDO', fechaInicio: '2026-12-05' };
  const sin = corporativo.construirAltaCorporativa(base); assert.equal(sin.tipoContrato.tipo, 'INDEFINIDO'); assert.equal(sin.tipoContrato.fechaFin, null); assert.equal('estudios' in sin, false);
  const con = corporativo.construirAltaCorporativa({ ...base, tipoContrato: 'FIJO', fechaFin: '2027-12-05', tieneEstudios: 'si', estudios: 'PREGRADO', institucion: ' Instituto ', titulo: ' Titulo ' });
  assert.equal(con.tipoContrato.fechaFin, '2027-12-05'); assert.equal(con.estudios.institucion, 'Instituto'); assert.equal(con.estudios.titulo, 'Titulo');
  for (const cambio of [{ fechaInicio: '' }, { tipoContrato: 'FIJO' }, { tieneEstudios: 'si' }, { tieneEstudios: 'si', estudios: 'PREGRADO', institucion: 'Instituto' }]) assert.throws(() => corporativo.construirAltaCorporativa({ ...base, ...cambio }));
});
// Payloads puros de las altas (solo importan tipos).
const altaTenant = cargarTsPuro(new URL('../src/app/services/acceso/altaUsuarioTenant.ts', import.meta.url));
function handlerModal(nombre, globals) {
  // El envío de cada modal vive en su hook (`hooks/use<Modal>Form.ts`).
  const file = new URL('../src/app/presentation/components/admin/usuarios-tenant/hooks/use' + nombre.replace('Modal', 'Form') + '.ts', import.meta.url);
  const source = fs.readFileSync(file, 'utf8'), sf = ts.createSourceFile(file.pathname, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let handler; function visit(n) { if (ts.isVariableDeclaration(n) && n.name.getText(sf) === 'handleSubmit') handler = n.initializer; ts.forEachChild(n, visit); } visit(sf);
  const js = ts.transpileModule('const run=' + handler.getText(sf) + ';globalThis.run=run;', { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const ctx = vm.createContext(globals); vm.runInContext(js, ctx); return ctx.run;
}
for (const modal of ['UsuarioGlobalModal', 'UsuarioCorporativoModal', 'UsuarioSuperAdminModal']) test(modal + ': resultado confirmado cierra y respuesta obsoleta no cierra otro modal', async () => {
  for (const result of [resultado, undefined]) {
    let closes = 0, count = 0; const n = notificaciones();
    const run = handlerModal(modal, {
      form: { ...tiposCorp.FORMULARIO_CORPORATIVO_VACIO, tipoContrato: 'INDEFINIDO', fechaInicio: '2026-12-05', tenantSuperAdminId: 'sa' },
      construirAltaCorporativa: corporativo.construirAltaCorporativa, esAlcanceSuperAdmin: () => false, esAlcanceCorporativo: () => true,
      construirAltaUsuarioGlobal: altaTenant.construirAltaUsuarioGlobal, construirAltaUsuarioSuperAdmin: altaTenant.construirAltaUsuarioSuperAdmin,
      normalizePublicIdForApi: x => x, scope: 'TENANT_GLOBAL', tenantCorporativo: null, token: 'jwt', saJerarquiaAncla: '', publicTenants: [{ iud: 'sa' }], loadingPublicTenants: false,
      onSubmit: async () => { count++; return result; }, onClose: () => { closes++; }, toast: n.toast,
      capturarCierre: () => () => { closes++; },
    });
    await run({ preventDefault() {} }); assert.equal(count, 1); assert.equal(closes, result ? 1 : 0); assert.equal(n.avisos.length, 0);
  }
});
test('GestionPersonas propaga el fallo legacy del registro publico y limpia el formulario confirmado', async () => {
  const file = new URL('../src/app/presentation/pages/admin/hooks/useGestionPersonas.ts', import.meta.url);
  const source = fs.readFileSync(file, 'utf8'), sf = ts.createSourceFile(file.pathname, source, ts.ScriptTarget.Latest, true);
  let handler; function visit(n) { if (ts.isVariableDeclaration(n) && n.name.getText(sf) === 'handleSubmit') handler = n.initializer; ts.forEachChild(n, visit); } visit(sf);
  const body = handler.getText(sf).replaceAll('import.meta.env.VITE_API_BASE_URL', "'/api'");
  const js = ts.transpileModule('globalThis.run=' + body, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const n = notificaciones(); let resets = 0, requests = 0;
  const ctx = vm.createContext({
    form: Object.fromEntries(['nombre', 'apellido', 'correo', 'password', 'tipoDocumento', 'numeroDocumento', 'telefono', 'tenantCorporativo', 'genero', 'nacionalidad', 'prefijo', 'fechaNacimiento'].map(x => [x, 'simulado'])),
    setSubmitting() {}, postRegistroClient: async () => { requests++; return { correoVerificacionEnviado: false, msg: 'Cuenta creada; requiere soporte.' }; },
    notificarResultadoAlta: n.modulo.notificarResultadoAlta, toast: n.toast, resetForm: () => { resets++; }, tab: 'crear', cargarPersonas() {},
  });
  vm.runInContext(js, ctx); await ctx.run({ preventDefault() {} });
  assert.equal(requests, 1); assert.equal(resets, 1); assert.deepEqual(n.avisos, [['warning', 'Cuenta creada; requiere soporte.']]);
});
test('rama de gobernanza conserva DTO confirmado y muestra advertencia en lugar de exito generico', () => {
  const file = new URL('../src/app/hooks/gobernanza/support/ejecucionEndpoint/presentacionResultado.ts', import.meta.url);
  const source = fs.readFileSync(file, 'utf8'), sf = ts.createSourceFile(file.pathname, source, ts.ScriptTarget.Latest, true);
  let branch, condition; function visit(n) { if (ts.isIfStatement(n) && n.expression.getText(sf).includes('response?.correoEnvio?.estado')) { branch = n.thenStatement; condition = n.expression; } ts.forEachChild(n, visit); } visit(sf);
  const js = ts.transpileModule('globalThis.run=(response)=>{if(' + condition.getText(sf) + ')' + branch.getText(sf) + '}', { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const n = notificaciones(); let texto;
  const ctx = vm.createContext({ endpoint: { id: 'alta', title: 'Alta' }, setResult: fn => { texto = fn({}).alta; }, notificarResultadoAlta: n.modulo.notificarResultadoAlta });
  vm.runInContext(js, ctx); ctx.run(resultado);
  assert.equal(JSON.parse(texto).correoEnvio.estado, 'fallido'); assert.deepEqual(n.avisos, [['warning', resultado.msg]]);
  const pendiente = { msg: 'Cuenta guardada; configuración pendiente.', correoEnvio: { estado: 'pospuesto', tipo: 'verificacion' }, configuracionAlta: { estado: 'pendiente', pasosPendientes: ['regla_dios'] } };
  ctx.run(pendiente); assert.equal(JSON.parse(texto).configuracionAlta.estado, 'pendiente'); assert.deepEqual(n.avisos[1], ['warning', pendiente.msg]);
});
test('la guardia real de apertura no cierra un modal reabierto ni ejecuta cierre tras desmontar', () => {
  let closes = 0;
  const h = montarHookPuro(new URL('../src/app/hooks/acceso/useCierreAltaVigente.ts', import.meta.url), 'useCierreAltaVigente', { open: true, onClose: () => { closes++; } });
  const viejo = h.render()(); h.render({ open: false }); h.render({ open: true }); viejo(); assert.equal(closes, 0);
  const nuevo = h.render()(); nuevo(); assert.equal(closes, 1);
  h.desmontar(); nuevo(); assert.equal(closes, 1);
});
test('configuracion pendiente o correo pospuesto muestran advertencia incluso si el correo anterior fue aceptado', () => {
  const n = notificaciones();
  n.modulo.notificarResultadoAlta({ configuracionAlta: { estado: 'pendiente', pasosPendientes: ['regla_dios'] }, correoEnvio: { estado: 'enviado', tipo: 'verificacion' } }, 'Alta completa');
  n.modulo.notificarResultadoAlta({ configuracionAlta: { estado: 'pendiente', pasosPendientes: ['regla_dios'] }, correoEnvio: { estado: 'pospuesto', tipo: 'verificacion' } }, 'Alta completa');
  n.modulo.notificarResultadoAlta({ configuracionAlta: { estado: 'completada', pasosPendientes: [] }, correoEnvio: { estado: 'enviado', tipo: 'verificacion' } }, 'Alta completa');
  assert.deepEqual(n.avisos.map(x => x[0]), ['warning', 'warning', 'success']); assert.match(n.avisos[0][1], /no repitas el registro/);
});
test('alta confirmada con configuracion pendiente se devuelve sin error para cerrar solo el formulario vigente', async () => {
  const pendiente = { msg: 'Cuenta guardada; configuración pendiente.', usuario: { iud: 'usuario' }, correoEnvio: { estado: 'pospuesto', tipo: 'verificacion' }, configuracionAlta: { estado: 'pendiente', pasosPendientes: ['regla_dios'] } };
  const h = alta({ crear: async () => pendiente }); const r = await h.render().ejecutar({});
  assert.equal(r, pendiente); assert.equal(h.render().error, null); assert.equal(h.posts.length, 1); assert.deepEqual(h.avisos, [['warning', pendiente.msg]]);
});
