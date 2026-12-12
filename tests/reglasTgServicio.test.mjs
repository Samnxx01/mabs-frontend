// Transporte real con HTTP simulado por servicioSandboxLoader; nunca usa la API real.
import test from 'node:test';import assert from 'node:assert/strict';
await import('./helpers/activarSandboxServicios.mjs');
const servicio = await import('../src/app/services/gobernanza/reglasTgService.ts');
const compat = await import('../src/app/presentation/pages/admin/gobernanza/reglas-tg/reglasTgApi.ts');
import {montarHookPuro} from './helpers/montarHookPuro.mjs';
test('servicio TG conserva endpoints, normalizacion y cabecera opaca en crear/actualizar/eliminar',async()=>{
 globalThis.__calls=[];globalThis.__resp={msg:'OK',data:[]};globalThis.__error=null;const cuerpo={vistaIds:['v1'],accionIds:['a1'],politicaIds:['p1']};
 await servicio.crearReglaTg('tenant',cuerpo);await servicio.actualizarReglaTg('cabecera-opaca','tenant',cuerpo);await servicio.desactivarReglaTg('cabecera-opaca');await servicio.eliminarReglaTg('cabecera-opaca');
 const c=globalThis.__calls;assert.deepEqual(c.map(x=>x.a[1].method),['POST','PUT','DELETE','DELETE']);assert.equal(c[1].a[1].headers['x-regla-id'],'cabecera-opaca');assert.deepEqual(c[0].a[1].body.permisos,[{vistaId:'v1',accionId:['a1']}]);assert.equal(compat.listarReglasTg,servicio.listarReglasTg);
});
test('metodos de vista propaga AbortSignal, codifica paths y normaliza respuesta',async()=>{
 globalThis.__calls=[];globalThis.__resp={data:{metodos:['post','DELETE']}};const signal=new AbortController().signal;
 assert.deepEqual(await servicio.obtenerMetodosVistaTg(['/admin/uno','/admin/dos'],signal),['POST','DELETE']);const c=globalThis.__calls[0];assert.equal(c.a[1].signal,signal);assert.ok(c.a[0].endsWith('paths=%2Fadmin%2Funo%2C%2Fadmin%2Fdos'));
});
test('hook cancela consulta anterior y descarta respuesta tardia de otra ruta',async()=>{
 let path='/gobernanza/crear-reglas-tg';const solicitudes=[];
 const h=montarHookPuro(new URL('../src/app/presentation/pages/admin/gobernanza/reglas-tg/useAccionesVista.ts',import.meta.url),'useAccionesVista',{modo:'crear'},{
 'react-router-dom':{useLocation:()=>({pathname:path})},'@/app/services/gobernanza/reglasTgService':{obtenerMetodosVistaTg:(paths,signal)=>new Promise(resolve=>solicitudes.push({paths,signal,resolve}))}
 },{AbortController},props=>props.modo);
 h.render();path='/otra/crear-reglas-tg';h.render();assert.equal(solicitudes[0].signal.aborted,true);solicitudes[1].resolve(['DELETE']);await h.asentar();assert.equal(h.render().soloLectura,true);solicitudes[0].resolve(['POST']);await h.asentar();assert.equal(h.render().soloLectura,true);h.desmontar();assert.equal(solicitudes[1].signal.aborted,true);
});
