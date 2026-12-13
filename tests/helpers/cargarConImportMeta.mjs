// Zona publicidad: igual que `cargar` de montarConReact, para un hook que usa `import.meta.env` en su propio cuerpo
// (la transpilación a CommonJS no lo admite). Solo sustituye los especificadores dados; sin red.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as React from 'react';
import ts from 'typescript';

export function cargarConImportMeta(ruta, modulos = {}, env = {}) {
  const archivo = path.join(process.cwd(), ruta);
  const codigo = ts.transpileModule(readFileSync(archivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: archivo,
  }).outputText.replaceAll('import.meta', '__importMeta');
  const exports = {};
  const requerir = (nombre) => {
    if (nombre === 'react') return React;
    if (nombre in modulos) return Object.assign(modulos[nombre], { __esModule: true });
    throw new Error(`Import sin simular: ${nombre}`);
  };
  new Function('exports', 'require', '__importMeta', codigo)(exports, requerir, { env });
  return exports;
}
