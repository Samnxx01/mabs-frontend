// Hooks completos con contexto real compartido; React, HTTP y eventos simulados, sin BD ni red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const diferida=()=>{let resolve,reject;const promise=new Promise((ok,fail)=>{resolve=ok;reject=fail;});return {promise,resolve,reject};};
const tablero=(id='actual')=>({registros:[{id}],flujo:[],kpi:{montoBaseTotal:100,montoComisionTotal:10},detalleProductos:{},paginacion:{page:1}});
const config=(percent=10)=>({config:{_id:'cfg',levels:[{gen:1,percent}]},capacidades:{puedeAgregarGeneracion:true,puedeConfigurarAlcance:true}});
function fixture(modal=false){
  let auth={token:'sesion',user:{_id:'a',rol:'DIOS',auth:{tenantScope:{tenantSuperAdminId:'raiz'}}}};
  let leer=async()=>modal?config():tablero(),escribir=async()=>({comisionCalculada:10,porcentajeTotal:10,evaluadas:1,afectadas:1,sinAfectacion:0});
  const lecturas=[],writes=[],avisos=[],rt={};
  const toast=Object.fromEntries(['success','error','warning','info'].map(tipo=>[tipo,msg=>avisos.push([tipo,msg])]));
  const ruta=modal?'../src/app/hooks/comisiones/useComisionArbolProducto.ts':'../src/app/presentation/pages/admin/hooks/useDashboardPipelineBComision.ts';
  const nombre=modal?'useComisionArbolProducto':'useDashboardPipelineBComision';
  const h=montarHookPuro(new URL(ruta,import.meta.url),nombre,modal?{open:true}:{},react=>{
    const contexto=cargarTsPuro(new URL('../src/app/hooks/comisiones/useContextoComisiones.ts',import.meta.url),{react,'@/app/providers/AuthProvider':{useAuth:()=>auth}});
    return {'@/app/hooks/comisiones/useContextoComisiones':contexto,'./useContextoComisiones':contexto,'react-toastify':{toast},
      '@/app/realtime/useComisionesRealtime':{useComisionesRealtime:fn=>{rt.recargar=fn;}},
      '@/app/realtime/useParametrizacionRealtime':{useParametrizacionRealtime:(_,fn,enabled,dirty)=>{Object.assign(rt,{recargar:fn,enabled,dirty});}},
      '@/app/services/pipelineBComisionService':{default:{obtenerDashboard:params=>{lecturas.push(params);return leer(params);},aprobar:id=>{writes.push(['aprobar',id]);return escribir();},reencolar:payload=>{writes.push(['reencolar',payload]);return escribir();}}},
      './dashboardPipelineBComisionTipos':{formatPesos:valor=>String(valor)},
      '@/app/services/dashboardVentaService':{VENTA_REFERIDO_ARBOL:{originType:'VENTA_REFERIDO',originId:'global'},default:{obtenerEstadoArbolReferido:()=>{lecturas.push('arbol');return leer();},guardarNivelesOrigen:payload=>{writes.push(payload);return escribir();}}},
      '@/app/services/comisiones/nivelesPipelineB':cargarTsPuro(new URL('../src/app/services/comisiones/nivelesPipelineB.ts',import.meta.url)),
    };
  },{Error});
  h.render();return {...h,lecturas,writes,avisos,rt,leer:fn=>{leer=fn;},escribir:fn=>{escribir=fn;},actor:id=>{auth={...auth,user:{...auth.user,_id:id}};}};
}
test('dashboard: filtro y pagina se actualizan juntos y una respuesta anterior no pisa la ultima',async()=>{
  const h=fixture();await h.asentar();h.render().setPage(4);await h.asentar();
  const vieja=diferida();h.leer(()=>vieja.promise);const p=h.render().loadDashboard();
  h.leer(async()=>tablero('pendiente'));h.render().setEstado('pendiente');assert.equal(h.render().dashboard,null);await h.asentar();
  vieja.resolve(tablero('antigua'));await p;assert.equal(h.render().registros[0].id,'pendiente');
  assert.equal(h.lecturas.at(-1).page,1);assert.equal(h.lecturas.at(-1).estado,'pendiente');
  assert.equal(h.lecturas.filter(x=>x.estado==='pendiente'&&x.page===4).length,0);
});
test('dashboard: cambiar actor oculta datos/voucher/modal y descarta callbacks de la sesion anterior',async()=>{
  const h=fixture();await h.asentar();const anterior=h.render();anterior.setVoucherDetalle({id:'privado'});anterior.setReencolarModalOpen(true);h.render();
  const vieja=diferida();h.leer(()=>vieja.promise);const p=anterior.loadDashboard();
  h.actor('b');h.leer(async()=>tablero('b'));const nuevo=h.render();assert.equal(nuevo.dashboard,null);assert.equal(nuevo.voucherDetalle,null);assert.equal(nuevo.reencolarModalOpen,false);
  await h.asentar();vieja.resolve(tablero('a'));await p;await anterior.aprobarComision({id:'privado'});assert.equal(h.writes.length,0);assert.equal(h.render().registros[0].id,'b');
});
test('dashboard: un bloqueo sincronico cubre doble aprobacion, otra fila y reencolado',async()=>{
  const h=fixture();await h.asentar();const d=diferida();h.escribir(()=>d.promise);
  const uno=h.render().aprobarComision({id:'a'}),dos=h.render().aprobarComision({id:'b'}),tres=h.render().confirmarReencolar();assert.equal(uno,dos);assert.equal(uno,tres);
  await h.asentar();assert.deepEqual(h.writes,[['aprobar','a']]);d.resolve({comisionCalculada:10,porcentajeTotal:10});await uno;assert.equal(h.render().operacionPendiente,false);
});
test('dashboard: PUT/POST confirmado refresca el filtro actual; fallo GET no repite la mutacion',async()=>{
  const h=fixture();await h.asentar();const d=diferida();h.escribir(()=>d.promise);const p=h.render().aprobarComision({id:'a'});await h.asentar();
  h.render().setPage(prev=>prev+1);await h.asentar();h.leer(async()=>{throw new Error('GET fallo');});d.resolve({comisionCalculada:10,porcentajeTotal:10});await p;
  assert.equal(h.writes.length,1);assert.equal(h.lecturas.at(-1).page,2);assert.ok(h.avisos.some(([t])=>t==='success'));assert.equal(h.render().operacionPendiente,false);
});
test('dashboard: reencolar mantiene payload y sync explicito sin convertir eventos realtime en escrituras',async()=>{
  const h=fixture();await h.asentar();await h.render().confirmarReencolar();assert.equal(h.writes.length,1);
  assert.equal(h.writes[0][1].scan,true);assert.equal(h.writes[0][1].limit,50);assert.equal(h.writes[0][1].fixOrigen,true);assert.equal(h.lecturas.at(-1).sincronizar,true);
  await h.rt.recargar();assert.equal(h.writes.length,1);assert.equal(h.lecturas.at(-1).sincronizar,false);
});
for(const accion of ['actor','desmontar'])test('dashboard: '+accion+' durante comando suprime avisos y lecturas posteriores',async()=>{
  const h=fixture();await h.asentar();const d=diferida();h.escribir(()=>d.promise);const p=h.render().aprobarComision({id:'a'});await h.asentar();
  if(accion==='actor'){h.actor('b');h.render();await h.asentar();}else h.desmontar();
  const lecturas=h.lecturas.length;d.resolve({comisionCalculada:10,porcentajeTotal:10});await p;assert.equal(h.avisos.length,0);assert.equal(h.lecturas.length,lecturas);
});
test('modal: carga config y capacidades juntas, guardado bloqueado si la lectura falla y retry recupera',async()=>{
  const h=fixture(true);h.leer(async()=>{throw new Error('Sin lectura');});await h.asentar();assert.equal(h.render().cargada,false);assert.equal(h.render().loading,false);
  await h.render().handleGuardar();assert.equal(h.writes.length,0);h.leer(async()=>config());await h.render().loadData();await h.asentar();assert.equal(h.render().cargada,true);assert.equal(h.render().puedeAgregarGeneracion,true);
});
test('modal: una respuesta de apertura anterior no pisa la reapertura ni sus capacidades',async()=>{
  const h=fixture(true),vieja=diferida();h.leer(()=>vieja.promise);await h.asentar();h.render({open:false});
  h.leer(async()=>config(35));h.render({open:true});await h.asentar();vieja.resolve({...config(5),capacidades:{puedeAgregarGeneracion:false,puedeConfigurarAlcance:false}});await h.asentar();
  assert.equal(h.render().levels[0].percent,'35');assert.equal(h.render().puedeAgregarGeneracion,true);
});
test('modal: GET realtime no pisa un borrador editado durante la espera',async()=>{
  const h=fixture(true);await h.asentar();const d=diferida();h.leer(()=>d.promise);const p=h.render().loadData();await h.asentar();
  const estado=h.render();estado.updateLevel(estado.levels[0].key,'percent','27');d.resolve(config(10));await p;assert.equal(h.render().levels[0].percent,'27');assert.equal(h.render().dirty,true);
  const antes=h.lecturas.length;await h.render().loadData();assert.equal(h.lecturas.length,antes);
});
test('modal: edicion y doble guardar en el mismo frame envian el borrador actual una sola vez',async()=>{
  const h=fixture(true);await h.asentar();const d=diferida();h.escribir(()=>d.promise);const estado=h.render();estado.updateLevel(estado.levels[0].key,'percent','33');
  const p=estado.handleGuardar(),doble=estado.handleGuardar();assert.equal(p,doble);await h.asentar();assert.equal(h.writes.length,1);assert.equal(h.writes[0].levels[0].percent,33);
  d.resolve({_id:'guardada',levels:[{gen:1,percent:33}]});await p;assert.equal(h.render().saving,false);
});
test('modal: guardado confirmado con GET/callback fallido avisa sin afirmar rollback ni repetir PUT',async()=>{
  for(const fallaCallback of [false,true]){
    const h=fixture(true);let callbacks=0;h.render({onSaved:()=>{callbacks++;if(fallaCallback)throw new Error('Callback fallo');}});await h.asentar();
    h.escribir(async()=>{h.leer(async()=>{throw new Error('GET fallo');});return {_id:'cfg',levels:[]};});await h.render().handleGuardar();
    assert.equal(h.writes.length,1);assert.equal(callbacks,1);assert.equal(h.render().configCargada,true);assert.ok(h.avisos.some(([tipo,msg])=>tipo==='warning'&&/guardo/.test(msg)));assert.equal(h.avisos.some(([tipo])=>tipo==='error'),false);
  }
});
test('modal: PUT anterior libera bloqueo pero no sobrescribe ni notifica la nueva apertura',async()=>{
  const h=fixture(true);let callbacks=0;h.render({onSaved:()=>{callbacks++;}});await h.asentar();const d=diferida();h.escribir(()=>d.promise);const p=h.render().handleGuardar();await h.asentar();
  h.render({open:false});h.leer(async()=>config(44));h.render({open:true});await h.asentar();d.resolve({_id:'cfg',levels:[]});await p;await h.asentar();
  assert.equal(h.render().saving,false);assert.equal(h.render().levels[0].percent,'44');assert.equal(callbacks,0);assert.equal(h.avisos.length,0);
});
test('Services: estado compuesto hace un GET y conserva config/capacidades del mismo payload',async()=>{
  const llamadas=[],payload={data:{_id:'cfg',levels:[]},capacidades:{puedeAgregarGeneracion:true}};
  const servicio=cargarTsPuro(new URL('../src/app/services/dashboardVentaService.ts',import.meta.url),{'./productosService':{},'./api':{apiFetch:async(...args)=>{llamadas.push(args);return payload;}}});
  const r=await servicio.default.obtenerEstadoArbolReferido();assert.equal(llamadas.length,1);assert.equal(llamadas[0][0],'/api/comisiones-origen/arbol-venta-referido');assert.equal(r.config,payload.data);assert.equal(r.capacidades.puedeConfigurarAlcance,false);
});
