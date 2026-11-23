import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
let codigo = fs.readFileSync(new URL('../src/app/services/reporteErrorService.ts', import.meta.url), 'utf8');
codigo = codigo.replace("import { apiFetch } from './api';", 'const apiFetch = async (...args) => { globalThis.__reporteLlamadas.push(args); return globalThis.__reporteRespuesta; };');
const js = ts.transpileModule(codigo, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
const service = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
test('envio y seguimiento usan /api/reportes-error y conservan el radicado', async () => {
  globalThis.__reporteLlamadas = []; globalThis.__reporteRespuesta = { data: { radicado: 'RPT-2026-000123', firma: 'FIRMA' } };
  const r = await service.enviarReporteError({ descripcionUsuario: 'Guardaba un rol' });
  assert.equal(r.radicado, 'RPT-2026-000123');
  assert.equal(globalThis.__reporteLlamadas[0][0], '/api/reportes-error');
  assert.equal(globalThis.__reporteLlamadas[0][1].method, 'POST');
  await service.consultarSeguimientoReporte(r.radicado);
  assert.equal(globalThis.__reporteLlamadas[1][0], '/api/reportes-error/seguimiento/RPT-2026-000123');
});
