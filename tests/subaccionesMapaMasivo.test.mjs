import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
let codigo=fs.readFileSync(new URL('../src/app/modules/subacciones-permisos/api/subacciones.api.ts',import.meta.url),'utf8');
codigo=codigo.replace("import { apiFetch } from '@/app/services/api';",'const apiFetch=async(url,options)=>{globalThis.__subCalls.push({url,options});if(options.method==="DELETE")return {data:{eliminadas:2}};const fuente=new URL(url,"http://prueba").searchParams.get("fuente");return {data:[{id:fuente,nombre:fuente,fuente,estado:false}]};};').replaceAll('import.meta.env','({})');
const js=ts.transpileModule(codigo,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const api=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
test('mapa consulta las tres fuentes e incluye inactivos y detalle',async()=>{
 globalThis.__subCalls=[];const mapa=await api.obtenerMapaRoles();assert.equal(mapa.length,3);
 assert.deepEqual(mapa.map(r=>r.fuente),['roles','rolesGlobales','rolesCorporativos']);
 for(const c of globalThis.__subCalls){assert.match(c.url,/incluirInactivos=true/);assert.match(c.url,/detalle=true/);}
});
test('masivo envia una sola operacion DELETE para el rol y fuente seleccionados',async()=>{
 globalThis.__subCalls=[];const r=await api.permitirTodasSubacciones('rol-1','rolesCorporativos');assert.equal(r.eliminadas,2);assert.equal(globalThis.__subCalls.length,1);
 const c=globalThis.__subCalls[0];assert.equal(c.options.method,'DELETE');assert.match(c.url,/roles\/rol-1\/bloqueos\?/);assert.match(c.url,/fuente=rolesCorporativos/);assert.match(c.url,/todos=true/);
});
