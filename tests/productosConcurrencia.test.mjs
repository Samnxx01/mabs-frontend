import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function montar(file, nombre, globals) {
  const states=[],refs=[],memos=[],effects=[];let si,ri,mi,ei;
  const memo=(fn,deps)=>{const i=mi++,old=memos[i];if(old&&deps.every((x,j)=>Object.is(x,old.deps[j])))return old.value;return(memos[i]={deps,value:fn()}).value;};
  const ctx=vm.createContext({...globals,
    useState(initial){const i=si++;states[i]??={value:typeof initial==='function'?initial():initial};return[states[i].value,v=>{states[i].value=typeof v==='function'?v(states[i].value):v;}];},
    useRef(initial){return refs[ri++]??={current:initial};},useMemo:memo,useCallback:(fn,deps)=>memo(()=>fn,deps),
    useEffect(fn,deps){const i=ei++,old=effects[i];if(old&&deps.every((x,j)=>Object.is(x,old.deps[j])))return;old?.cleanup?.();effects[i]={deps,cleanup:fn()};},
  });
  const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
    .replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm,'').replace(/export /g,'');
  vm.runInContext(source+`\nglobalThis.hook=${nombre};`,ctx);
  return{render(props){si=ri=mi=ei=0;return ctx.hook(props);},desmontar(){effects.forEach(x=>x.cleanup?.());}};
}
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
test('carga reciente prevalece; un aviso solo de stock evita recargar los catalogos',async()=>{
  const requests=[];let invalidar,stocks=0;
  const servicio={listarProductosVentasAdmin:()=>new Promise(resolve=>requests.push(resolve)),listarProductosAdmin:async()=>[],listarCategorias:async()=>[],listarTiposProducto:async()=>[]};
  const m=montar('src/app/hooks/productos/useProductosDatos.ts','useProductosDatos',{
    productosService:servicio,inventarioService:{listarUnidadesMedida:async()=>[],listarMonedasCop:async()=>[],stockActual:async()=>{stocks++;return[];}},
    reglasContablesService:{listarActivas:async()=>[]},reglasVentasService:{listarActivas:async()=>[]},
    useInventarioRealtime:fn=>invalidar=fn,useRealtimeConnectionStatus:()=>true,mapProduct:x=>x,tiposPersistidosUnicos:x=>x,stockKardexPorSku:()=>({}),toast:{error(){}}
  });
  const h=m.render(),segunda=h.loadData();requests[1]([{id:'nuevo'}]);await segunda;requests[0]([{id:'viejo'}]);await flush();
  assert.equal(m.render().productos[0].id,'nuevo');await invalidar({scopes:['stock','movimientos']});assert.equal(requests.length,2);assert.equal(stocks,3);
});
function edicion() {
  const requests=[],saves=[],confirmaciones=[],eliminados=[];
  const m=montar('src/app/hooks/productos/useProductoEdicion.ts','useProductoEdicion',{
    EMPTY_PRODUCT:{id:'',coloresPermitidos:[],reglasContables:[],reglasVentas:[]},PLACEHOLDER:'',isBlobUrl:()=>false,mapProduct:x=>x,
    resolverCodigoTipoProducto:x=>x,monedaCopId:x=>x.id,useTiposReglaVenta:()=>({tipos:[]}),
    useProductoMedia:()=>({pendingMedia:[],removedMediaIds:[],clearMediaSelection(){}}),
    productoReglas:{reglasMasivasProducto:()=>[],validarGuardadoProducto:()=>null,buildProductoPayload:x=>x},
    productoMedia:{guardarProductoConMedia:(...args)=>new Promise(resolve=>saves.push({args,resolve}))},
    Swal:opciones=>new Promise(resolve=>confirmaciones.push({opciones,resolve})),
    productosService:{obtenerProductoAdmin:id=>new Promise(resolve=>requests.push({id,resolve})),
      eliminarProductoAdmin:async id=>{eliminados.push(id);return{eliminadoFisicamente:true};}},
    toast:{error(){},success(){},info(){}},
  });
  const props={productosCatalogo:[],tiposProducto:[],reglasContables:[],reglasVentas:[],unidadesMedida:[],monedasCatalogoActivas:[],loadData:async()=>true,setProductos(){},obtenerStockKardexSku:()=>1,limitesCatalogo:{},MAX_PRODUCT_IMAGES:1};
  return{...m,render:()=>m.render(props),requests,saves,confirmaciones,eliminados};
}
test('un detalle atrasado no abre encima de la edicion de otro producto',async()=>{
  const m=edicion();let h=m.render();const p=h.openView({id:'a'});h.openEdit({id:'b'});m.requests[0].resolve({id:'a'});await p;
  h=m.render();assert.equal(h.dialogType,'edit');assert.equal(h.form.id,'b');
});
test('doble guardado envia una sola escritura y no cierra el dialogo posterior',async()=>{
  const m=edicion();m.render().openEdit({id:'a'});let h=m.render();const a=h.onSave(),b=h.onSave();assert.equal(m.saves.length,1);
  h.openEdit({id:'b'});m.saves[0].resolve({id:'a'});await Promise.all([a,b]);h=m.render();assert.equal(h.form.id,'b');assert.equal(h.openDialog,true);
});

test('eliminar no duplica confirmaciones y cancelar libera el bloqueo',async()=>{
  const m=edicion();m.render().openDelete({id:'a'});const h=m.render();h.onEliminar();h.onEliminar();assert.equal(m.confirmaciones.length,1);
  m.confirmaciones[0].resolve({isConfirmed:false});await flush();assert.equal(m.eliminados.length,0);
  h.onEliminar();assert.equal(m.confirmaciones.length,2);m.confirmaciones[1].resolve({isConfirmed:true});await flush();assert.deepEqual(m.eliminados,['a']);
});

test('cada switch evita envios repetidos y libera su bloqueo al terminar',async()=>{
  const source=fs.readFileSync('src/app/hooks/useGestionProductos.ts','utf8');
  const ast=ts.createSourceFile('h.ts',source,ts.ScriptTarget.Latest,true);
  const hook=ast.statements.find(x=>ts.isFunctionDeclaration(x)&&x.name?.text==='useGestionProductos');
  const nombres=['onTogglePublished','onToggleDestacado','onToggleAfectaInventario'];
  const statements=hook.body.statements.filter(x=>ts.isVariableStatement(x)&&x.declarationList.declarations.some(d=>nombres.includes(d.name.getText(ast))));
  const requests=[];const ctx=vm.createContext({operacionesEnCurso:{current:new Set()},
    productosService:{actualizarProductoAdmin:(id,payload)=>new Promise(resolve=>requests.push({id,payload,resolve}))},
    setProductos(){},mapProduct:x=>x,errorMessage:String,toast:{success(){},error(){}}});
  const compiled=ts.transpileModule(statements.map(x=>x.getText(ast)).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInContext(compiled+'\nglobalThis.acciones=['+nombres.join(',')+'];',ctx);
  for(const fn of ctx.acciones){const n=requests.length,p=fn({id:'p'}),repetida=fn({id:'p'});assert.equal(requests.length,n+1);requests.at(-1).resolve({id:'p'});await Promise.all([p,repetida]);assert.equal(ctx.operacionesEnCurso.current.size,0);}
});
