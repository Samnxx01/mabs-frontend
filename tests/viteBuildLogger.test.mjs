import test from 'node:test';
import assert from 'node:assert/strict';
import { crearLoggerVitePrivado, sanearDiagnosticoBuild } from '../scripts/vite-logger-privado.mjs';
test('conserva diagnostico de compilacion con modulo y linea',()=>{
 const mensajes=[];const logger=crearLoggerVitePrivado({info:(...a)=>mensajes.push(a),warn:(...a)=>mensajes.push(a),error:(...a)=>mensajes.push(a)});
 const error=new Error('No se pudo resolver modulo');logger.error('src/pagina.tsx:14: No se pudo resolver ./Modulo',{error});
 assert.match(mensajes[0][1],/src\/pagina\.tsx:14/);assert.match(mensajes[0][1],/Modulo/);assert.equal(logger.hasErrorLogged(error),true);
});
test('oculta secretos y URLs sin esconder archivos de compilacion',()=>{
 const s=sanearDiagnosticoBuild('src/pagina.tsx secreto-conocido https://user:clave@servidor/api?token=privado Bearer jwtprivado',{API_KEY:'secreto-conocido'});
 assert.match(s,/src\/pagina\.tsx/);for(const privado of ['secreto-conocido','user:clave','servidor','jwtprivado'])assert.equal(s.includes(privado),false);
});
test('no instala globalmente la consola privada en el proceso de build',()=>{
 const antes=console.error;crearLoggerVitePrivado();assert.equal(console.error,antes);
});
test('warnOnce no repite avisos',()=>{
 let veces=0;const logger=crearLoggerVitePrivado({warn:()=>{veces++;}});logger.warnOnce('Aviso');logger.warnOnce('Aviso');assert.equal(veces,1);
});
