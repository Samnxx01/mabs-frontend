// Valida que los componentes (.tsx) no concentren lógica que debe vivir en services/hooks/utils.
// Reglas (con baseline "trinquete": lo existente queda congelado y no puede crecer):
//   1. HTTP directo: un .tsx no debe importar axios/axiosClient/apiFetch ni llamar fetch(); usar app/services.
//   2. Tamaño: un .tsx no debe superar MAX_LINES líneas.
//   3. Estado: un .tsx no debe superar MAX_USESTATE llamadas a useState(.
//   4. Dirección de dependencias: los servicios (app/services) y hooks (app/hooks) NO importan desde
//      app/presentation (componentes/páginas). La dependencia va siempre presentation -> hooks -> services.
// Uso:
//   node scripts/validate-frontend-layers.mjs                    -> valida (exit 1 si hay violaciones nuevas)
//   node scripts/validate-frontend-layers.mjs --update-baseline  -> regenera el baseline con el estado actual
import fs from 'node:fs/promises';
import { analizarModulo } from './frontend-layer-analysis.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(root, 'src');
const baselinePath = path.join(root, 'scripts', 'frontend-layers-baseline.json');

const MAX_LINES = 800;
const MAX_USESTATE = 8;

// Import (valor o tipo) desde la capa de presentación, por alias o ruta relativa.

const toPosix = (p) => p.split(path.sep).join('/');

async function walk(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(abs));
    else if (entry.isFile() && abs.endsWith('.tsx')) out.push(abs);
  }
  return out;
}

/** Archivos .ts/.tsx de servicios y hooks que importan desde presentation (dependencia invertida). */
async function walkCapasBajas(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walkCapasBajas(abs));
    else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(abs);
  }
  return out;
}

const dependenciaInversa = [];
for (const capa of ['services', 'hooks', 'types', 'utils']) {
  for (const file of await walkCapasBajas(path.join(srcRoot, 'app', capa))) {
    if (analizarModulo(await fs.readFile(file, 'utf8'), file).dependencias.some(({ destino }) => {
      const resolved = destino.startsWith('@/') ? path.resolve(srcRoot, destino.slice(2)) : path.resolve(path.dirname(file), destino);
      return resolved.startsWith(path.join(srcRoot, 'app', 'presentation') + path.sep);
    })) dependenciaInversa.push(toPosix(path.relative(srcRoot, file)));
  }
}
dependenciaInversa.sort();

const medido = {};
for (const file of await walk(srcRoot)) {
  const source = await fs.readFile(file, 'utf8');
  const rel = toPosix(path.relative(srcRoot, file));
  const analysis = analizarModulo(source, file);
  medido[rel] = { lineas: analysis.lineas, useState: analysis.estados, httpDirecto: analysis.http.length > 0 };
}

if (process.argv.includes('--update-baseline')) {
  const baseline = { maxLines: MAX_LINES, maxUseState: MAX_USESTATE, dependenciaInversa, archivos: {} };
  for (const [rel, m] of Object.entries(medido)) {
    const excede = m.lineas > MAX_LINES || m.useState > MAX_USESTATE || m.httpDirecto;
    if (excede) baseline.archivos[rel] = { lineas: m.lineas, useState: m.useState, httpDirecto: m.httpDirecto };
  }
  await fs.writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, 'utf8');
  console.log(`Baseline actualizado: ${Object.keys(baseline.archivos).length} archivos congelados, ${dependenciaInversa.length} con dependencia invertida.`);
  process.exit(0);
}

let baseline = { archivos: {} };
try {
  baseline = JSON.parse(await fs.readFile(baselinePath, 'utf8'));
} catch {
  console.error('Falta scripts/frontend-layers-baseline.json. Ejecuta con --update-baseline.');
  process.exit(1);
}

const fallos = [];
// Límite absoluto para todos los módulos, incluidos hooks, contratos y servicios.
// HTTP también se controla en hooks/helpers .ts que permanezcan en presentación.
for (const file of await walkCapasBajas(srcRoot)) {
  const rel = toPosix(path.relative(srcRoot, file));
  const analysis = analizarModulo(await fs.readFile(file, 'utf8'), file);
  if (analysis.lineas > 2000) fallos.push(`SIZE ${rel}: ${analysis.lineas} líneas (máximo absoluto 2000)`);
  if (rel.startsWith('app/presentation/') && file.endsWith('.ts') && analysis.http.length) {
    fallos.push(`HTTP ${rel}: transporte directo en presentación (líneas ${analysis.http.join(', ')})`);
  }
}
const mejoras = [];
const inversaCongelada = new Set(baseline.dependenciaInversa || []);
for (const rel of dependenciaInversa) {
  if (!inversaCongelada.has(rel)) fallos.push(`DEPS  ${rel}: un servicio/hook no debe importar desde app/presentation; mover el contrato a app/services o app/types`);
}
for (const rel of inversaCongelada) {
  if (!dependenciaInversa.includes(rel)) mejoras.push(rel);
}
for (const [rel, m] of Object.entries(medido)) {
  const base = baseline.archivos[rel];
  const tope = (limite, baseValor) => Math.max(limite, baseValor ?? 0);
  if (m.httpDirecto && !base?.httpDirecto) {
    fallos.push(`HTTP  ${rel}: llamada directa a axios/fetch; moverla a app/services`);
  }
  if (m.lineas > tope(MAX_LINES, base?.lineas)) {
    fallos.push(`SIZE  ${rel}: ${m.lineas} líneas (tope ${tope(MAX_LINES, base?.lineas)})`);
  }
  if (m.useState > tope(MAX_USESTATE, base?.useState)) {
    fallos.push(`STATE ${rel}: ${m.useState} useState (tope ${tope(MAX_USESTATE, base?.useState)})`);
  }
  if (base && !(m.lineas > MAX_LINES || m.useState > MAX_USESTATE || m.httpDirecto)) {
    mejoras.push(rel);
  }
}

if (mejoras.length) {
  console.log(`Archivos ya cumplen la regla; quítalos del baseline (--update-baseline): ${mejoras.length}`);
  for (const rel of mejoras) console.log(`  OK ${rel}`);
}
if (fallos.length) {
  for (const f of fallos) console.error(f);
  console.error(`\nViolaciones nuevas: ${fallos.length}`);
  process.exit(1);
}
console.log(`Capas frontend OK (${Object.keys(medido).length} componentes; ${Object.keys(baseline.archivos).length} congelados en baseline).`);
