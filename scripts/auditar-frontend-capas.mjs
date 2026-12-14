import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analizarModulo } from './frontend-layer-analysis.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const posix = (p) => p.split(path.sep).join('/');
async function walk(dir) {
  const results = await Promise.all((await fs.readdir(dir, { withFileTypes: true })).map(async (entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : /\.(ts|tsx)$/.test(file) && !file.endsWith('.d.ts') ? [file] : [];
  }));
  return results.flat();
}
const archivos = [];
for (const file of (await walk(src)).sort()) {
  const rel = posix(path.relative(src, file));
  const analysis = analizarModulo(await fs.readFile(file, 'utf8'), file);
  const inversas = /^(app\/(services|hooks|types|utils)\/)/.test(rel) ? analysis.dependencias.filter(({ destino }) => {
    if (!destino.startsWith('@/') && !destino.startsWith('.')) return false;
    const target = destino.startsWith('@/') ? path.join(src, destino.slice(2)) : path.resolve(path.dirname(file), destino);
    return posix(path.relative(src, target)).startsWith('app/presentation/');
  }) : [];
  archivos.push({ archivo: rel, lineas: analysis.lineas, estados: analysis.estados,
    httpEnPresentacion: rel.startsWith('app/presentation/') ? analysis.http : [], dependenciasInversas: inversas });
}
const hallazgos = archivos.filter((a) => a.lineas > 2000 || a.estados > 8 || a.httpEnPresentacion.length || a.dependenciasInversas.length);
const report = { archivosAnalizados: archivos.length, mayoresDe2000: archivos.filter((a) => a.lineas > 2000).length,
  httpEnPresentacion: archivos.filter((a) => a.httpEnPresentacion.length).length,
  dependenciasInversas: archivos.filter((a) => a.dependenciasInversas.length).length, hallazgos };
if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`# Inventario de capas frontend\n\nArchivos analizados: ${report.archivosAnalizados}. Mayores de 2000 líneas: ${report.mayoresDe2000}. HTTP en presentación: ${report.httpEnPresentacion}. Dependencias inversas: ${report.dependenciasInversas}.\n`);
  console.log('El tamaño y el número de estados son señales para revisión manual; no prueban por sí solos una infracción de SOLID. Se incluyen hooks locales dentro de presentación. Este análisis sintáctico no certifica equivalencia funcional ni detecta todos los efectos indirectos.\n');
  console.log('| Archivo | Líneas | Estados | Líneas HTTP | Dependencias hacia presentación |\n|---|---:|---:|---|---|');
  for (const a of hallazgos) console.log(`| \`${a.archivo}\` | ${a.lineas} | ${a.estados} | ${a.httpEnPresentacion.join(', ')} | ${a.dependenciasInversas.map((d) => `L${d.linea}: ${d.destino}`).join('; ')} |`);
}
