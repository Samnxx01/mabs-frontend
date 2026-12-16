import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source=fs.readFileSync('src/app/hooks/checkout/useCheckout.ts','utf8');
const ast=ts.createSourceFile('hook.ts',source,ts.ScriptTarget.Latest,true);
const hook=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='useCheckout');
const names=['continuarConDatosFacturacion','solicitarTerceroParaPago'];
const statements=hook.body.statements.filter(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>names.includes(d.name.getText(ast))));
const compiled=ts.transpileModule(statements.map(n=>n.getText(ast)).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
function montar(){
  const requests=[],pasos=[];
  const ctx=vm.createContext({preparandoRef:{current:false},solicitandoRef:{current:false},
    facturarATerceroAlterno:false,datosFacturacionSesion:{esTerceroAlterno:false},
    setDatosFacturacionSesion(){},clearDatosFacturacionInvitado(){},setPreparing(){},clearCheckoutFacturacionHandoff(){},setActiveStep:p=>pasos.push(p),
    prepararPago:datos=>new Promise((resolve,reject)=>requests.push({datos,resolve,reject})),toast:{error(){}},
  });vm.runInContext(compiled+'\nglobalThis.continuar=continuarConDatosFacturacion;globalThis.solicitar=solicitarTerceroParaPago;',ctx);
  return{ctx,requests,pasos};
}
test('continuar y solicitar tercero no duplican la preparacion fiscal en un doble clic',async()=>{
  const m=montar();const a=m.ctx.solicitar(),b=m.ctx.solicitar();assert.equal(m.requests.length,1);m.requests[0].resolve(true);await Promise.all([a,b]);assert.deepEqual(m.pasos,[1]);
});
test('fallar preparacion libera el bloqueo sin avanzar y permite confirmar de nuevo',async()=>{
  const m=montar();const a=m.ctx.continuar({});m.requests[0].reject(Error('simulado'));await a;assert.equal(m.pasos.length,0);
  const b=m.ctx.continuar({});assert.equal(m.requests.length,2);m.requests[1].resolve(true);await b;assert.deepEqual(m.pasos,[1]);
});
