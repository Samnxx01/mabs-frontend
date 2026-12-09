/** Navegador real con pantallas reales y backend de memoria; no importa App ni acepta URL de backend externo. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, writeFile, access } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';

const root = fileURLToPath(new URL('../', import.meta.url));
const salida = join(root, 'generated/auditoria-comisiones');
await mkdir(salida, { recursive: true });
const candidatos = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
let ejecutable;
for (const candidato of candidatos) { try { await access(candidato); ejecutable = candidato; break; } catch {} }
if (!ejecutable) throw new Error('Falta un navegador Chromium instalado; no se descarga automaticamente.');
const fixture = nombre => join(root, 'tests/browser', nombre);
await build({ entryPoints: [fixture('escenarioComisiones.tsx')], bundle: true, outfile: join(salida, 'bundle.js'), jsx: 'automatic', sourcemap: false,
  define: { 'process.env.NODE_ENV': '"development"', 'import.meta.env': '{"DEV":true,"MODE":"auditoria"}' },
  alias: { '@/app/providers/AuthProvider': fixture('authSimulada.tsx'), '@/app/services/api': fixture('apiSimulada.ts'),
    '@/app/presentation/actions/GovernedButton': fixture('accionesSimuladas.tsx'), '@': join(root, 'src') },
  plugins: [{ name: 'api-fixture', setup(builder) { builder.onResolve({ filter: /(^|\/)api$/ }, args => {
    if (args.importer.includes('src/app/services')) return { path: fixture('apiSimulada.ts') };
  }); } }], logLevel: 'warning' });
const css = await postcss([tailwindcss({ config: join(root, 'tailwind.config.cjs'), content: [join(root, 'src/**/*.tsx'), fixture('*.tsx')] })])
  .process('@tailwind base;@tailwind components;@tailwind utilities;:root{--background:0 0% 100%;--foreground:222 47% 11%;--card:0 0% 100%;--card-foreground:222 47% 11%;--popover:0 0% 100%;--popover-foreground:222 47% 11%;--primary:220 60% 45%;--primary-foreground:0 0% 100%;--secondary:210 40% 96%;--secondary-foreground:222 47% 11%;--muted:210 40% 96%;--muted-foreground:215 16% 40%;--border:214 32% 86%;--input:214 32% 86%;--ring:220 60% 45%;--radius:.5rem;--info:210 70% 92%;--info-foreground:215 65% 22%;--success:140 50% 94%;--success-foreground:140 70% 22%;--warning:40 80% 94%;--warning-foreground:35 80% 24%;--button-foreground:222 47% 11%;--destructive:0 60% 45%;}', { from: undefined });
await writeFile(join(salida, 'utilidades.css'), css.css);

const id = '11111111-1111-5111-8111-111111111111';
const estado = { dashboard: 0, aprobaciones: 0, arbol: 0, guardados: 0, conciliaciones: 0, getArbolFalla: false, fallaTrasGuardar: false,
  retardo: 15, percent: 10, endpoints: [], transaccionesSimuladas: { inicio: 0, commit: 0 }, consultasSimuladas: 0 };
const esperar = ms => new Promise(ok => setTimeout(ok, ms));
function dashboard(actor, numero) {
  return { kpi: {}, funnel: {atribuciones:{total:1,active:1,resolved:0,expired:0}}, flujo: [], registros: [{ id, referenciaPersonalizada: `REF-${actor}-${numero}`, estado: 'pendiente',
    omisionCodigo: 'AUTORREFERENCIA', aprobacion: { estado: 'PENDIENTE' }, montoBase: 100, montoComisionTotal: 10, sponsor: null, comprador: null, producto: null, items: [], vouchersArbol: [] }],
    paginacion: { page: 1, pagina: 1, totalPages: 1, totalPaginas: 1, total: 1, limit: 15 } };
}
const server = createServer(async (req, res) => {
  const inicio = performance.now(), url = new URL(req.url, 'http://fixture.invalid');
  const responder = (status, payload) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(payload)); };
  try {
    if (url.pathname.startsWith('/api/')) {
      const actor = String(req.headers['x-audit-actor'] || 'actor-a');
      let body = ''; for await (const chunk of req) { body += chunk; if (body.length > 65536) throw new Error('Payload excesivo'); }
      const payload = body ? JSON.parse(body) : {};
      await esperar(estado.retardo); // Latencia artificial declarada; no se presenta como tiempo de DB real.
      if (url.pathname === '/api/comisiones-pipeline-b/dashboard') { estado.dashboard++; estado.consultasSimuladas++; return responder(200, { data: dashboard(actor, estado.dashboard) }); }
      if (url.pathname.endsWith('/aprobar')) {
        estado.aprobaciones++; estado.transaccionesSimuladas.inicio++; estado.transaccionesSimuladas.commit++;
        return responder(200, { data: { comisionCalculada: 10, porcentajeTotal: 10 } });
      }
      if (url.pathname === '/api/comisiones-origen/arbol-venta-referido') {
        estado.arbol++; estado.consultasSimuladas++;
        if (estado.getArbolFalla) { estado.getArbolFalla = false; return responder(503, { msg: 'Lectura simulada no disponible.' }); }
        return responder(200, { data: { _id: 'cfg-simulada', levels: [{ gen: 1, percent: estado.percent }] }, capacidades: { puedeAgregarGeneracion: true, puedeConfigurarAlcance: true } });
      }
      if (url.pathname === '/api/comisiones-origen/niveles' && req.method === 'PUT') {
        estado.guardados++; estado.transaccionesSimuladas.inicio++; estado.percent = payload.levels[0].percent; estado.transaccionesSimuladas.commit++;
        if (estado.fallaTrasGuardar) estado.getArbolFalla = true;
        return responder(200, { data: { _id: 'cfg-simulada', levels: payload.levels } });
      }
      if (url.pathname.includes('recuperaciones-alta')) {
        const tarea = { id, tipo: 'verificacion', estado: 'revision', motivo: 'ENVIO_INCIERTO', intentos: 2, reintentable: false, conciliable: true };
        if (url.pathname.endsWith('/conciliar')) { estado.conciliaciones++; return responder(200, { confirmado: false, tarea, msg: 'No hay evidencia suficiente. La tarea conserva revision; no se reenvio correo.' }); }
        return responder(200, { tareas: [tarea], limite: 50, siguiente: null });
      }
      return responder(404, { msg: 'Endpoint no simulado: ' + url.pathname });
    }
    if (url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const archivo = { '/bundle.js': 'bundle.js', '/bundle.css': 'bundle.css', '/utilidades.css': 'utilidades.css' }[url.pathname];
    if (archivo) { res.writeHead(200, { 'Content-Type': archivo.endsWith('.js') ? 'text/javascript' : 'text/css' }); return res.end(await readFile(join(salida, archivo))); }
    if (url.pathname !== '/') { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Auditoria aislada MABS</title><link rel="stylesheet" href="/utilidades.css"><link rel="stylesheet" href="/bundle.css"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
  } catch { responder(500, { msg: 'Fallo de fixture, sin operaciones externas.' }); }
  finally { if (url.pathname.startsWith('/api/')) estado.endpoints.push({ ruta: url.pathname, metodo: req.method, ms: performance.now() - inicio }); }
});
await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
const origen = `http://127.0.0.1:${server.address().port}`;
const perfil = await mkdtemp(join(salida, 'perfil-'));
const proceso = spawn(ejecutable, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-sync', '--disable-component-update', '--remote-debugging-port=0', '--window-size=1365,900', `--user-data-dir=${perfil}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket, evaluar;
const bloqueadas = [], excepciones = [], muestras = [];
try {
  let port;
  for (let intento = 0; intento < 100; intento++) { try { port = Number((await readFile(join(perfil, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break; } catch { await esperar(100); } }
  if (!port) throw new Error('No se pudo iniciar CDP con perfil aislado.');
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  socket = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
  let siguiente = 0; const pendientes = new Map();
  const send = (method, params = {}) => new Promise((ok, fail) => {
    const id = ++siguiente; const timer = setTimeout(() => { pendientes.delete(id); fail(new Error('CDP timeout: ' + method)); }, 15000);
    pendientes.set(id, { ok, fail, timer }); socket.send(JSON.stringify({ id, method, params }));
  });
  socket.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (msg.id) { const p = pendientes.get(msg.id); if (p) { clearTimeout(p.timer); pendientes.delete(msg.id); msg.error ? p.fail(new Error(msg.error.message)) : p.ok(msg.result); } }
    if (msg.method === 'Runtime.exceptionThrown') excepciones.push(msg.params.exceptionDetails.text);
    if (msg.method === 'Fetch.requestPaused') {
      const p = msg.params, permitido = p.request.url.startsWith(origen + '/');
      if (!permitido) bloqueadas.push(p.request.url);
      void send(permitido ? 'Fetch.continueRequest' : 'Fetch.failRequest', permitido ? { requestId: p.requestId } : { requestId: p.requestId, errorReason: 'BlockedByClient' }).catch(() => {});
    }
  };
  evaluar = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'Fallo en navegador'); return r.result.value; };
  const hasta = async expression => { for (let i = 0; i < 500; i++) { if (await evaluar(expression)) return; await esperar(20); } throw new Error('No se cumplio condicion DOM: ' + expression); };
  const click = texto => evaluar(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(texto)});if(!b)throw Error('Boton ausente');b.click();return true})()`);
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1365, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: origen });
  await hasta("document.body.innerText.includes('REF-actor-a-1')");
  console.log('Navegador: dashboard real cargado con API simulada.');
  const aprobadasAntes = estado.aprobaciones;
  await evaluar("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Aprobar y calcular'));b.click();b.click();})()");
  await hasta("window.__audit.renders.length>2 && !document.body.innerText.includes('Cargando trazabilidad')");
  for (let n=0;n<100&&estado.aprobaciones===aprobadasAntes;n++) await esperar(20);
  await esperar(150); assert.equal(estado.aprobaciones-aprobadasAntes, 1);
  await evaluar("window.__audit.abrir()"); await hasta("[...document.querySelectorAll('input')].some(x=>x.value==='10')");
  const input = await evaluar("(()=>{const a=[...document.querySelectorAll('[role=dialog] input')];a[1].focus();a[1].select();return a.length})()"); assert.ok(input>=2);
  await hasta("![...document.querySelectorAll('[role=dialog] button')].find(x=>x.textContent.includes('Guardar')).disabled");
  await evaluar("(()=>{const x=[...document.querySelectorAll('[role=dialog] input')][1];x.focus();x.select()})()");
  await send('Input.insertText', { text: '33' }); await hasta("[...document.querySelectorAll('[role=dialog] input')][1].value==='33'"); estado.fallaTrasGuardar = true;
  const guardadosAntes = estado.guardados;
  await evaluar("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Guardar árbol'));b.click();b.click();})()");
  await hasta("document.body.innerText.includes('La configuracion se guardo, pero no se pudo recargar')");
  assert.equal(estado.guardados-guardadosAntes, 1); assert.equal(estado.percent,33); estado.fallaTrasGuardar=false;
  await writeFile(join(salida,'modal-desktop.png'), Buffer.from((await send('Page.captureScreenshot', { format:'png' })).data,'base64'));
  await evaluar("window.__audit.cerrar()"); await esperar(100);
  await click('Recuperación de altas'); await hasta("document.body.innerText.includes('Conciliar con proveedor')");
  await click('Conciliar con proveedor'); await hasta("document.body.innerText.includes('No hay evidencia suficiente')"); assert.equal(estado.conciliaciones,1);
  // API/repositorio simulados con 15ms artificiales. Son tiempos de navegador local, no de MongoDB/produccion.
  for(let n=0;n<40;n++) {
    const antes=estado.dashboard, inicio=performance.now(); await click('Actualizar');
    for(let i=0;i<300&&estado.dashboard===antes;i++)await esperar(10);
    const esperado=estado.dashboard;await hasta(`document.body.innerText.includes('REF-actor-a-${esperado}')`);muestras.push(performance.now()-inicio);
  }
  await evaluar("[...document.querySelectorAll('.Toastify__close-button')].forEach(b=>b.click())"); await esperar(400);
  await send('Emulation.setDeviceMetricsOverride', { width:390,height:844,deviceScaleFactor:1,mobile:true });
  await evaluar("window.__audit.abrir()"); await hasta("[...document.querySelectorAll('[role=dialog] input')].some(x=>x.value==='33')");
  await writeFile(join(salida,'modal-mobile.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const geometria=await evaluar("({innerWidth,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,viewport:visualViewport.width,scale:visualViewport.scale,dialog:document.querySelector('[role=dialog]').getBoundingClientRect().toJSON()})");assert.equal(geometria.scrollWidth,390);assert.equal(geometria.scale,1);assert.ok(geometria.dialog.left>=0&&geometria.dialog.right<=390);
  console.log(JSON.stringify({geometria}));
  const browser=await evaluar("({userAgent:navigator.userAgent,errores:window.__audit.errores,renders:window.__audit.renders,navigation:performance.getEntriesByType('navigation')[0]?.toJSON()})");
  assert.deepEqual(browser.errores,[]); assert.deepEqual(excepciones,[]); assert.deepEqual(bloqueadas,[]);
  const percentil=(lista,p)=>{const x=[...lista].sort((a,b)=>a-b);return x[Math.ceil(x.length*p)-1]??null;};
  const duraciones=browser.renders.filter(x=>x.id==='dashboard').map(x=>x.duracion);
  const reporte={condiciones:{entorno:'Chromium headless local, React development/profiling',datos:'memoria, sin BD ni proveedor real',latenciaArtificialMs:15,muestras:40,viewport:'1365x900; captura adicional 390x844',cache:'bundle local caliente para muestras de refresh',p99:'no reportado por tamano de muestra',pendiente:'DB, consultas y latencia desplegadas requieren entorno separado autorizado'},
    funcional:{dobleAprobacion:estado.aprobaciones-aprobadasAntes,dobleGuardado:estado.guardados-guardadosAntes,guardadoConfirmadoAunqueFalleGET:estado.percent===33,conciliacionSinReenvio:estado.conciliaciones===1,redExterna:bloqueadas.length,erroresJS:excepciones.length},
    refreshDOMms:{p50:percentil(muestras,.5),p95:percentil(muestras,.95),muestras},renderReactMs:{p50:percentil(duraciones,.5),p95:percentil(duraciones,.95),muestras:duraciones.length},
    geometria,endpointsSimulados:estado.endpoints,transaccionesSimuladas:estado.transaccionesSimuladas,consultasSimuladas:estado.consultasSimuladas,navegador:browser.userAgent};
  await writeFile(join(salida,'resultado.json'),JSON.stringify(reporte,null,2)+'\n');console.log(JSON.stringify({funcional:reporte.funcional,refreshDOMms:{p50:reporte.refreshDOMms.p50,p95:reporte.refreshDOMms.p95},renderReactMs:reporte.renderReactMs,artefactos:salida},null,2));
} catch (error) { console.error(error); console.error(await evaluar?.('JSON.stringify({dom:document.body.innerText,errors:window.__audit?.errores})')); console.error(excepciones,bloqueadas,estado.endpoints); throw error; } finally { socket?.close(); proceso.kill(); server.closeAllConnections(); await new Promise(ok=>server.close(ok)); }

