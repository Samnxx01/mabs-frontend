import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import axios from 'axios';
let codigo = ts.transpileModule(fs.readFileSync(new URL('../src/app/services/api.ts', import.meta.url), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
codigo = codigo.replace(/^import[\s\S]*?from ['"][^'"]+['"];$/gm, '').replaceAll('import.meta.env', '({ PROD: false })');
globalThis.__axiosAmbitos = axios;
globalThis.__validarHost = async () => {};
const stubs = 'const registrarCacheSesion=()=>{}; const axios=globalThis.__axiosAmbitos; const AUTH_COOKIE_MODE=true; const TOKEN_CENTINELA="cookie";'+
'const getAuthToken=()=>globalThis.__ambitoToken; const haySesion=()=>Boolean(getAuthToken()); const getCsrfToken=()=>"csrf-test";'+
'const guardarCsrfToken=()=>{}; const limpiarSesion=()=>{}; const actualizarAutoVinculoDesdeRespuesta=()=>{}; const invalidateSplashLogoCache=()=>{};'+
'const registrarRedireccion=()=>{}; const reportarPeticionLentaFrontend=()=>{}; const guardarAvisoRedireccion=()=>{};'+
'const getVistaConsumidoraActual=()=>globalThis.__ambitoRuta; const getCadenaComponentes=()=>[]; const grabarConsumo=(...a)=>globalThis.__ambitoGrabadas.push(a);'+
'const validarHostSaliente=(...a)=>globalThis.__validarHost(...a);'+
'const esStatusReportable=s=>s===409||(s>=500&&![502,503,504].includes(s)); const emitirErrorApiReportable=e=>globalThis.__ambitoEventos.push(e);';
const api = await import('data:text/javascript;base64,' + Buffer.from(stubs+codigo).toString('base64'));
const mapa = new Map();
globalThis.localStorage = { getItem:k=>mapa.get(k)||null, setItem:(k,v)=>mapa.set(k,v), removeItem:k=>mapa.delete(k) };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.window = { location: { pathname: '/public/render/productos' } };
function preparar(status=200) {
  globalThis.__ambitoToken='cookie'; globalThis.__ambitoRuta='/public/render/productos'; globalThis.__ambitoEventos=[]; globalThis.__ambitoGrabadas=[];
  let recibida;
  api.axiosClient.defaults.adapter = async config => { recibida=config; return { status, statusText: 'Error simulado', data: JSON.stringify({ msg:'Fallo real', ok:status===200 }), headers:{'content-type':'application/json'}, config }; };
  return ()=>recibida;
}
test('API publica no envia cookies, token ni CSRF aunque haya sesion', async () => {
  const llamada=preparar();
  await api.apiFetchPublic('/api/catalogo-prueba', { headers:{authorization:'privado', METASPLOIT:'privado','x-csrf-token':'privado'} });
  assert.equal(llamada().withCredentials,false);
  for(const clave of ['authorization','metasploit','x-csrf-token']) assert.equal(llamada().headers.has(clave),false);
});
test('API privada conserva credenciales y sus errores reales son reportables', async () => {
  const llamada=preparar(500);
  await assert.rejects(api.apiFetch('/api/privada-prueba'));
  assert.equal(llamada().withCredentials,true);
  assert.equal(globalThis.__ambitoEventos[0].ambitoApi,'PRIVADA');
});
test('revalidacion de sesion no registra APIs en la vista publica ni abre reporte', async () => {
  preparar(500);
  await assert.rejects(api.apiFetch('/api/registro/sesion/actual',{proposito:'sesion'}));
  assert.equal(globalThis.__ambitoGrabadas.length,0);
  assert.equal(globalThis.__ambitoEventos.length,0);
});
test('error publico real se identifica como publico para un usuario con sesion', async () => {
  preparar(500);
  await assert.rejects(api.apiFetchPublic('/api/publica-fallida'));
  assert.equal(globalThis.__ambitoEventos[0].ambitoApi,'PUBLICA');
});
test('visitante sin sesion no recibe modal que exige autenticacion', async () => {
  preparar(500); globalThis.__ambitoToken=null;
  await assert.rejects(api.apiFetchPublic('/api/publica-visitante'));
  assert.equal(globalThis.__ambitoEventos.length,0);
});
test('401 de una API publica no cierra la sesion existente', async () => {
  preparar(401);
  await assert.rejects(api.apiFetchPublic('/api/publica-401'));
  assert.equal(globalThis.window.location.pathname,'/public/render/productos');
  assert.equal(globalThis.__ambitoToken,'cookie');
});

test('una respuesta tardia conserva la pantalla que inicio la peticion', async () => {
  preparar(500); let terminar;
  api.axiosClient.defaults.adapter=async config=>{ await new Promise(r=>{terminar=r;}); return {status:500,statusText:'Fallo',data:JSON.stringify({msg:'Fallo'}),headers:{'content-type':'application/json'},config}; };
  const tarea=api.apiFetch('/api/tardia');
  await new Promise(r=>setImmediate(r));
  globalThis.__ambitoRuta='/otra-pantalla'; terminar(); await assert.rejects(tarea);
  assert.equal(globalThis.__ambitoEventos[0].ruta,'/public/render/productos');
});
test('AuthProvider revalida sesion con API propia y sin redireccion automatica', async () => {
  let codigo=ts.transpileModule(fs.readFileSync(new URL('../src/app/services/authService.ts',import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
  codigo=codigo.replace("import { apiFetch } from './api';",'const apiFetch=async(...args)=>{globalThis.__sesionArgs=args; return {ok:true,perfil:null};};');
  const auth=await import('data:text/javascript;base64,'+Buffer.from(codigo).toString('base64'));
  await auth.getCurrentSession();
  assert.equal(globalThis.__sesionArgs[0],'/api/registro/sesion/actual');
  assert.equal(globalThis.__sesionArgs[1].proposito,'sesion');
  assert.equal(globalThis.__sesionArgs[1].logoutOn401,false);
});

test('guardia de dominios: un host no permitido se rechaza antes de llegar al adaptador (la peticion no sale)', async () => {
  const llamada = preparar();
  const vistos = [];
  globalThis.__validarHost = async (url, propios) => {
    vistos.push([url, propios]);
    if (url.includes('malo.test')) throw Object.assign(new Error('no permitido'), { code: 'DOMINIO_NO_PERMITIDO' });
  };
  try {
    await assert.rejects(api.axiosClient.post('https://malo.test/tokens', {}), { code: 'DOMINIO_NO_PERMITIDO' });
    assert.equal(llamada(), undefined, 'el adaptador no llego a ejecutarse');
    await api.apiFetch('/api/propia');
    assert.equal(llamada().url, '/api/propia');
    assert.equal(vistos[0][0], 'https://malo.test/tokens');
  } finally {
    globalThis.__validarHost = async () => {};
  }
});

test('errores: raw conserva el statusText y añade msg del servidor; JSON añade data', async () => {
  preparar();
  const adaptador = (data) => async config => ({ status: 409, statusText: 'Conflict', data, headers: { 'content-type': 'application/json' }, config });
  api.axiosClient.defaults.adapter = adaptador(new Blob([JSON.stringify({ msg: 'No aceptada', codigo: 'CONFLICTO' })]));
  await assert.rejects(api.apiFetch('/api/pdf', { responseType: 'raw' }), { message: 'Conflict', msgServidor: 'No aceptada', codigo: 'CONFLICTO', status: 409 });
  api.axiosClient.defaults.adapter = adaptador('<html>');
  await assert.rejects(api.apiFetch('/api/pdf', { responseType: 'raw' }), (e) => e.message === 'Conflict' && e.msgServidor === undefined);
  api.axiosClient.defaults.adapter = adaptador(JSON.stringify({ msg: 'Repetida', data: { id: 'f1' } }));
  await assert.rejects(api.apiFetch('/api/emitir', { method: 'POST', body: {} }), (e) => e.message === '[409] Repetida' && e.data.id === 'f1');
});
