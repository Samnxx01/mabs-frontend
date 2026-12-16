import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const compilar = source => ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
  .replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm,'').replace(/export /g,'');
function montar() {
  const states=[],refs=[],memos=[],effects=[],pedidos=[],auditorias=[],procesos=[],correos=[],pdf=[],revocados=[];
  let si,ri,mi,ei,realtime;
  const memo=(fn,deps)=>{const i=mi++,old=memos[i];if(old&&deps.every((x,j)=>Object.is(x,old.deps[j])))return old.value;return(memos[i]={deps,value:fn()}).value;};
  const pedir=(cola,args)=>new Promise((resolve,reject)=>cola.push({args,resolve,reject}));
  const ctx=vm.createContext({
    useState(initial){const i=si++;states[i]??={value:typeof initial==='function'?initial():initial};return[states[i].value,v=>{states[i].value=typeof v==='function'?v(states[i].value):v;}];},
    useRef(initial){return refs[ri++]??={current:initial};},useMemo:memo,useCallback:(fn,deps)=>memo(()=>fn,deps),
    useEffect(fn,deps){const i=ei++,old=effects[i];if(old&&deps.every((x,j)=>Object.is(x,old.deps[j])))return;old?.cleanup?.();effects[i]={deps,cleanup:fn()};},
    useParametrizacionRealtime(){},usePedidosAprobadosRealtime:fn=>realtime=fn,useRealtimeConnectionStatus:()=>true,
    ESTADO_FORM_VACIO:{codigo:'',nombre:''},conDetalleConciliacion:x=>x,toast:{error(){},success(){},warning(){}},
    carritoService:{listarPedidosAprobados:args=>pedir(pedidos,args),listarAuditoriasProducto:args=>pedir(auditorias,args),
      listarProcesosEnCurso:args=>pedir(procesos,args),listarEstadosPedido:async()=>({data:[]}),reenviarCorreoFacturaPedido:id=>pedir(correos,id)},
    obtenerFacturaPdf:pedido=>pedir(pdf,pedido),URL:{createObjectURL:blob=>'blob:'+blob,revokeObjectURL:url=>revocados.push(url)},
  });
  vm.runInContext(compilar(fs.readFileSync('src/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito.ts','utf8'))+'\nglobalThis.hook=usePedidosAprobadosCarrito;',ctx);
  return{pedidos,auditorias,procesos,correos,pdf,revocados,render(){si=ri=mi=ei=0;return ctx.hook();},evento:evento=>realtime(evento),desmontar(){effects.forEach(x=>x.cleanup?.());}};
}
const respuesta={data:[],total:1,totalVentasAprobadas:1190,totalVentasSinImpuestos:1000,totalImpuestosVentas:190,comisionWompiEstimada:{comisionBase:1,ivaComision:2,descuentoTotal:3,netoEstimado:1187},moneda:'COP'};
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
test('fallar la recarga reinicia todos los indicadores fiscales juntos',async()=>{
  const m=montar();m.render();m.pedidos[0].resolve(respuesta);await flush();let h=m.render();assert.equal(h.totalImpuestosVentas,190);
  const p=h.cargar();m.pedidos[1].reject(Error('simulado'));await p;h=m.render();assert.deepEqual([h.totalVentasAprobadas,h.totalVentasSinImpuestos,h.totalImpuestosVentas],[0,0,0]);
});
test('auditoria atrasada no reemplaza pagina ni dispara recuperacion de pagina vieja',async()=>{
  const m=montar(),h=m.render();const vieja=h.cargarAuditorias({pagina:4}),nueva=h.cargarAuditorias({pagina:1});
  m.auditorias[1].resolve({data:[{id:'nuevo'}],total:5});await nueva;m.auditorias[0].resolve({data:[],total:1});await vieja;
  const actual=m.render();assert.equal(actual.auditoriaPagina,1);assert.equal(actual.auditorias[0].id,'nuevo');assert.equal(m.auditorias.length,2);
});
test('un error de procesos anterior no borra el resultado reciente del socket',async()=>{
  const m=montar();m.render();const p=m.evento({scopes:['procesos-carrito']});m.procesos[1].resolve({data:[{id:'actual'}],resumen:{publicos:1}});await p;
  m.procesos[0].reject(Error('viejo'));await flush();assert.equal(m.render().procesos[0].id,'actual');
});
test('reenviar correo evita doble escritura y permite reintentar tras error',async()=>{
  const m=montar(),h=m.render(),pedido={id:'p'};const a=h.reenviarCorreoFactura(pedido),b=h.reenviarCorreoFactura(pedido);assert.equal(m.correos.length,1);
  m.correos[0].reject(Error('error'));await Promise.all([a,b]);const c=h.reenviarCorreoFactura(pedido);assert.equal(m.correos.length,2);m.correos[1].resolve({msg:'ok'});await c;
});
test('visor ignora PDF atrasado y libera URLs al sustituir o desmontar',async()=>{
  const m=montar(),h=m.render();const a=h.visualizarFactura({id:'a'}),b=h.visualizarFactura({id:'b'});
  m.pdf[1].resolve({blob:'b',fileName:'b.pdf'});await b;m.render();m.pdf[0].resolve({blob:'a',fileName:'a.pdf'});await a;
  assert.equal(m.render().facturaPreview.url,'blob:b');m.desmontar();assert.deepEqual(m.revocados,['blob:b']);
});
test('desmontar descarta datos del listado pendientes',async()=>{
  const m=montar();m.render();m.desmontar();m.pedidos[0].resolve({...respuesta,data:[{id:'viejo'}]});await flush();assert.equal(m.render().pedidos.length,0);
});

test('servicio PDF conserva el snapshot fiscal y no descarga si falla la emision',async()=>{
  const llamadas=[];let fallo=false;
  const ctx=vm.createContext({carritoService:{emitirComprobantePedidoPdf:async payload=>{llamadas.push(['emitir',payload]);if(fallo)throw Error('emision fallida');},
    descargarComprobantePedidoPdf:async id=>{llamadas.push(['descargar',id]);return{blob:{},fileName:'pedido.pdf'};}}});
  vm.runInContext(compilar(fs.readFileSync('src/app/services/admin/pedidoFacturaPdfService.ts','utf8'))+'\nglobalThis.obtener=obtenerFacturaPdf;',ctx);
  const pedido={transactionId:'tx',invoiceNumber:'FAC',total:1190,moneda:'COP',facturacion:{email:'ficticio@example.test'},items:[{nombre:'Producto',sku:'SKU',cantidad:1,precioVentaCobrado:1190}]};
  await ctx.obtener(pedido);assert.deepEqual(llamadas.map(x=>x[0]),['emitir','descargar']);assert.equal(llamadas[0][1].snapshot.total,1190);assert.equal(llamadas[0][1].snapshot.items[0].price,1190);
  fallo=true;await assert.rejects(ctx.obtener(pedido),/emision fallida/);assert.equal(llamadas.filter(x=>x[0]==='descargar').length,1);
});
test('realtime conserva scopes acumulados sin solapar recargas',async()=>{
  let listener,cleanup,liberar;const timers=[],recibidos=[];
  const ctx=vm.createContext({useRef:v=>({current:v}),useEffect:fn=>cleanup=fn(),PEDIDOS_APROBADOS_BROWSER_EVENT:'pedidos',
    window:{addEventListener:(_,fn)=>listener=fn,removeEventListener:()=>listener=null},
    setTimeout:fn=>{const t={fn};timers.push(t);return t;},clearTimeout:t=>{if(t)t.cancelado=true;}});
  vm.runInContext(compilar(fs.readFileSync('src/app/realtime/usePedidosAprobadosRealtime.ts','utf8'))+'\nglobalThis.hook=usePedidosAprobadosRealtime;',ctx);
  ctx.hook(e=>{recibidos.push(e);return new Promise(r=>liberar=r);});
  const tick=()=>{for(const t of timers.splice(0))if(!t.cancelado)t.fn();};
  listener({detail:{scopes:['pedidos']}});tick();listener({detail:{scopes:['auditorias-pago']}});listener({detail:{scopes:['ventas-referenciadas']}});tick();assert.equal(recibidos.length,1);
  liberar();await flush();tick();assert.equal(recibidos.length,2);assert.deepEqual([...recibidos[1].scopes],['auditorias-pago','ventas-referenciadas']);cleanup();liberar();await flush();tick();assert.equal(listener,null);assert.equal(recibidos.length,2);
});
