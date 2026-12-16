import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compilar = source => ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
  .replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm,'').replace(/export /g,'');
function montar() {
  const cleanups=[], peticiones=[], stocks=[], kardex=[], errores=[];
  const ctx=vm.createContext({useRef:v=>({current:v}),useCallback:f=>f,useEffect:fn=>cleanups.push(fn()),
    stockFiltro:{sku:'SKU1'},bodegaVistaStock:'ANTERIOR',setBodegaVistaStock(){},
    setStockActual:x=>stocks.push(x),setStockConsulta(){},setKardex:(...x)=>kardex.push(x),
    inventarioCalculos:{buildResumenStockConsulta:(rows,sku,bodega)=>({rows,sku,bodega})},
    toast:{error:x=>errores.push(x)},console:{error(){}},
    inventarioService:{stockActual:args=>new Promise(resolve=>peticiones.push({tipo:'stock',args,resolve})),
      listarKardex:args=>new Promise(resolve=>peticiones.push({tipo:'kardex',args,resolve}))}});
  vm.runInContext(compilar(fs.readFileSync('src/app/hooks/inventario/useInventarioLecturas.ts','utf8'))+'\nglobalThis.iniciarLectura=useInventarioLecturas();',ctx);
  const source=fs.readFileSync('src/app/hooks/useInventario.ts','utf8');
  const ast=ts.createSourceFile('hook.ts',source,ts.ScriptTarget.Latest,true);
  const hook=ast.statements.find(x=>ts.isFunctionDeclaration(x)&&x.name?.text==='useInventario');
  const vars=hook.body.statements.filter(x=>ts.isVariableStatement(x)&&x.declarationList.declarations.some(d=>['aplicarFiltroStock','handleBodegaVistaStockChange'].includes(d.name.getText(ast))));
  vm.runInContext(compilar(vars.map(x=>x.getText(ast)).join('\n'))+'\nglobalThis.consultar=aplicarFiltroStock;globalThis.cambiar=handleBodegaVistaStockChange;',ctx);
  return{ctx,peticiones,stocks,kardex,errores,desmontar:()=>cleanups.forEach(fn=>fn?.())};
}
const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve();};
test('cambiar bodega consulta la nueva aunque React aun no haya renderizado',async()=>{
  const m=montar();m.ctx.cambiar('NUEVA');assert.equal(m.peticiones[0].args.bodega,'NUEVA');assert.equal(m.peticiones[1].args.bodega,'NUEVA');
  m.peticiones.forEach(x=>x.resolve([]));await flush();
});
test('stock y kardex descartan respuestas atrasadas y conservan el mismo filtro',async()=>{
  const m=montar();const a=m.ctx.consultar({bodega:'A'}),b=m.ctx.consultar({bodega:'B'});
  m.peticiones.slice(2).forEach(x=>x.resolve(['nuevo']));await b;
  m.peticiones.slice(0,2).forEach(x=>x.resolve(['viejo']));await a;
  assert.equal(m.stocks.length,1);assert.equal(m.stocks[0][0],'nuevo');assert.equal(m.kardex[0][1].bodega,'B');
});
test('desmontar impide que una lectura pendiente actualice la pantalla',async()=>{
  const m=montar();const a=m.ctx.consultar();m.desmontar();m.peticiones.forEach(x=>x.resolve([]));await a;assert.equal(m.stocks.length,0);
});
test('realtime agrupa scopes durante una recarga y retira listener al desmontar',async()=>{
  let listener,cleanup,liberar;const tareas=[],recibidos=[];
  const ctx=vm.createContext({useRef:v=>({current:v}),useEffect:fn=>cleanup=fn(),
    INVENTARIO_BROWSER_EVENT:'inventario',window:{addEventListener:(_,f)=>listener=f,removeEventListener:()=>listener=null},
    setTimeout:fn=>{const item={fn};tareas.push(item);return item;},clearTimeout:item=>{if(item)item.cancelado=true;}});
  vm.runInContext(compilar(fs.readFileSync('src/app/hooks/inventario/useInventarioRealtime.ts','utf8'))+'\nglobalThis.hook=useInventarioRealtime;',ctx);
  ctx.hook(evento=>{recibidos.push(evento);return new Promise(r=>liberar=r);});
  const tick=()=>{for(const item of tareas.splice(0))if(!item.cancelado)item.fn();};
  listener({detail:{scopes:['stock']}});tick();
  listener({detail:{scopes:['compras']}});listener({detail:{scopes:['ajustes']}});tick();assert.equal(recibidos.length,1);
  liberar();await flush();tick();assert.equal(recibidos.length,2);assert.deepEqual([...recibidos[1].scopes],['compras','ajustes']);
  cleanup();liberar();await flush();tick();assert.equal(listener,null);assert.equal(recibidos.length,2);
});
