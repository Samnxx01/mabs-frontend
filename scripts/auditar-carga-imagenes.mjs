import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const root = process.cwd();
const archivos = [];
function recorrer(dir) { for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, entrada.name); if (entrada.isDirectory()) recorrer(p); else if (/\.(tsx?|jsx?|css)$/.test(p)) archivos.push(p); } }
recorrer(path.join(root, 'src'));
const filas = [], pendientes = [];
for (const archivo of archivos) {
  const texto = fs.readFileSync(archivo, 'utf8');
  const relativo = path.relative(root, archivo).replaceAll('\\', '/');
  if (archivo.endsWith('.css')) {
    if ([...texto.matchAll(/url\(([^)]+)\)/g)].some(m => !m[1].trim().replace(/^["']/, '').startsWith('data:'))) pendientes.push({ archivo: relativo, motivo: 'Fondo CSS externo pendiente de precarga' });
    continue;
  }
  const source = ts.createSourceFile(archivo, texto, ts.ScriptTarget.Latest, true, archivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const precargaEnHook = source.statements.some(n => {
    if (!ts.isImportDeclaration(n) || !n.importClause?.namedBindings || !ts.isNamedImports(n.importClause.namedBindings)) return false;
    if (!n.importClause.namedBindings.elements.some(e => /^use[A-Z]/.test(e.name.text))) return false;
    const spec = n.moduleSpecifier.text;
    const base = spec.startsWith('@/') ? path.join(root, 'src', spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(archivo), spec) : null;
    if (!base) return false;
    const destino = [base, base+'.ts', base+'.tsx', base+'.js'].find(p => fs.existsSync(p) && fs.statSync(p).isFile());
    return destino && /useImagenPrecargada\s*\(/.test(fs.readFileSync(destino, 'utf8'));
  });
  const controladas = new Set();
  for (const n of source.statements) if (ts.isImportDeclaration(n) && /ImagenDinamica$/.test(n.moduleSpecifier.text || '')) controladas.add(n.importClause?.name?.text);
  const fila = { archivo: relativo, imagenes: 0, avatares: 0, fondos: 0, primitivas: 0 };
  function visitar(n) {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const tag = n.tagName.getText(source);
      if (controladas.has(tag)) fila.imagenes++;
      if (tag === 'AvatarImage') fila.avatares++;
      if (tag === 'img' || tag === 'image' || tag === 'AvatarPrimitive.Image') {
        fila.primitivas++;
        if (!relativo.endsWith('/common/ImagenDinamica.tsx') && !(relativo.endsWith('/ui/avatar.tsx') && texto.includes('useImagenPrecargada'))) pendientes.push({ archivo: relativo, motivo: 'Imagen nativa sin control de decodificacion' });
      }
    }
    if (ts.isPropertyAssignment(n) && n.name.getText(source) === 'backgroundImage') {
      fila.fondos++;
      if (!texto.includes('useImagenPrecargada') && !precargaEnHook) pendientes.push({ archivo: relativo, motivo: 'Fondo sin precarga' });
    }
    ts.forEachChild(n, visitar);
  }
  visitar(source);
  if (fila.imagenes || fila.avatares || fila.fondos || fila.primitivas) filas.push(fila);
}
const informe = { archivosRevisados: archivos.length, imagenes: filas.reduce((n,f) => n+f.imagenes,0), avatares: filas.reduce((n,f) => n+f.avatares,0), fondos: filas.reduce((n,f) => n+f.fondos,0), pendientes, archivos: filas };
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/auditoria-imagenes.json', JSON.stringify(informe, null, 2)+'\n');
console.log(JSON.stringify({ archivosRevisados: informe.archivosRevisados, imagenes: informe.imagenes, avatares: informe.avatares, fondos: informe.fondos, pendientes }));
if (pendientes.length) process.exitCode=1;
