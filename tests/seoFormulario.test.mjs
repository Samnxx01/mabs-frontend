import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync('src/app/utils/seoFormulario.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { validarSeoFormulario, aLista, aTexto } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const base = { siteUrl: '', titulo: '', descripcion: '', google: '', bing: '', publicas: '', bloqueadas: '' };

test('SEO mantiene campos opcionales y separacion de rutas por comas o saltos', () => {
  assert.deepEqual(validarSeoFormulario(base).errores, []);
  assert.deepEqual(aLista(' /uno, /dos\n\n /tres '), ['/uno', '/dos', '/tres']);
  assert.equal(aTexto(['/uno', '/dos']), '/uno\n/dos');
});

test('SEO conserva los limites inclusivos de titulo, descripcion, codigos y rutas', () => {
  const validos = { ...base, titulo: 'a'.repeat(70), descripcion: 'a'.repeat(200), google: 'a'.repeat(200), bing: 'b'.repeat(200), publicas: Array(50).fill('/ok').join('\n'), bloqueadas: '/' + 'a'.repeat(199) };
  assert.deepEqual(validarSeoFormulario(validos).errores, []);
  for (const [campo, valor] of Object.entries({ titulo: 'a'.repeat(71), descripcion: 'a'.repeat(201), google: 'a'.repeat(201), bing: 'a'.repeat(201), publicas: Array(51).fill('/ok').join('\n'), bloqueadas: '/' + 'a'.repeat(200) })) {
    assert.equal(validarSeoFormulario({ ...base, [campo]: valor }).errores.length, 1, campo);
  }
});

test('SEO mantiene protocolos, codigos de verificacion y rutas admitidas', () => {
  for (const siteUrl of ['https://ejemplo.com', 'http://ejemplo.com', ' https://ejemplo.com/ruta ']) {
    assert.deepEqual(validarSeoFormulario({ ...base, siteUrl }).errores, []);
  }
  for (const siteUrl of ['ftp://ejemplo.com', 'ejemplo.com']) assert.equal(validarSeoFormulario({ ...base, siteUrl }).errores.length, 1);
  assert.deepEqual(validarSeoFormulario({ ...base, google: ' abc_123-Z ', bing: ' xyz_789 ' }).errores, []);
  for (const publicas of ['sin-barra', '/con espacio', '/<html>', '/"comillas"']) {
    assert.equal(validarSeoFormulario({ ...base, publicas }).errores.length, 1);
  }
  assert.equal(validarSeoFormulario({ ...base, google: 'google-site-verification=abc' }).errores.length, 1);
});

test('SEO conserva el aviso de descripcion truncada sin bloquear el guardado', () => {
  for (const descripcion of ['Texto,', 'Texto; ', 'Texto:']) {
    const resultado = validarSeoFormulario({ ...base, descripcion });
    assert.equal(resultado.descripcionTruncada, true);
    assert.deepEqual(resultado.errores, []);
  }
  assert.equal(validarSeoFormulario({ ...base, descripcion: 'Texto.' }).descripcionTruncada, false);
});
