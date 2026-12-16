import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function montar() {
  const states=[], refs=[], memos=[], effects=[], requests=[], errors=[];
  let si=0,ri=0,mi=0,ei=0;
  const memo=(fn,deps)=>{const i=mi++,old=memos[i];if(old&&deps.every((x,j)=>Object.is(x,old.deps[j])))return old.value;return(memos[i]={deps,value:fn()}).value;};
  const ctx=vm.createContext({
    useState(initial){const i=si++;states[i]??={value:initial};return[states[i].value,v=>{states[i].value=typeof v==='function'?v(states[i].value):v;}];},
    useRef(initial){return refs[ri++]??={current:initial};},useMemo:memo,useCallback:(fn,deps)=>memo(()=>fn,deps),
    useEffect(fn,deps){const i=ei++,old=effects[i];if(old&&deps.every((x,j)=>Object.is(x,old.deps[j])))return;old?.cleanup?.();effects[i]={deps,cleanup:fn()};},
    useComisionesRealtime(){},formatPesos:String,
    toast:{error:x=>errors.push(x),success(){},info(){},warning(){}},
    pipelineBComisionService:{obtenerDashboard:args=>new Promise((resolve,reject)=>requests.push({args,resolve,reject}))},
  });
  const source=ts.transpileModule(fs.readFileSync('src/app/presentation/pages/admin/hooks/useDashboardPipelineBComision.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
    .replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm,'').replace(/export /g,'');
  vm.runInContext(source+'\nglobalThis.hook=useDashboardPipelineBComision;',ctx);
  return{requests,errors,render(){si=ri=mi=ei=0;return ctx.hook();},unmount(){effects.forEach(x=>x.cleanup?.());}};
}
const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve();};

test('una respuesta anterior no reemplaza el filtro actual',async()=>{
  const m=montar();let h=m.render();h.setEstado('pendiente');m.render();
  m.requests[1].resolve({registros:[],revision:2});await flush();
  m.requests[0].resolve({registros:[],revision:1});await flush();
  assert.equal(m.render().dashboard.revision,2);
});
test('cambiar estado desde otra pagina consulta directamente la primera',()=>{
  const m=montar();let h=m.render();h.setPage(4);h=m.render();h.setEstado('procesada');m.render();
  assert.equal(m.requests.length,3);assert.equal(m.requests[2].args.page,1);assert.equal(m.requests[2].args.estado,'procesada');
});
test('un error atrasado o posterior al desmontaje no borra datos ni avisa',async()=>{
  const m=montar();let h=m.render();h.setPage(2);m.render();m.requests[1].resolve({registros:[],revision:2});await flush();
  m.requests[0].reject(Error('viejo'));await flush();assert.equal(m.render().dashboard.revision,2);assert.equal(m.errors.length,0);
  const p=m.render().loadDashboard();m.unmount();m.requests[2].reject(Error('cerrado'));await p;assert.equal(m.errors.length,0);
});
