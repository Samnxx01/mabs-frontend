import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';

// Ejecuta las reglas puras reales sin DOM, HTTP ni servidor.
const source = readFileSync(new URL('../src/app/utils/seoFormulario.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { validarFormularioSeo, aLista, aTexto } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const datos = { siteUrl: '', titulo: '', descripcion: '', google: '', bing: '', publicas: '', bloqueadas: '' };

test('SEO conserva defaults vacíos, separadores y conversión de rutas', () => {
  assert.deepEqual(validarFormularioSeo(datos).errores, []);
  assert.deepEqual(aLista(' /uno, /dos\n\n/tres '), ['/uno', '/dos', '/tres']);
  assert.equal(aTexto(['/uno', '/dos']), '/uno\n/dos');
  const validacion = validarFormularioSeo({ ...datos, siteUrl: 'https://ejemplo.com', google: 'Codigo_123-ab', publicas: '/uno,/dos' });
  assert.deepEqual(validacion.errores, []);
  assert.deepEqual(validacion.listaPublicas, ['/uno', '/dos']);
});

test('SEO rechaza dominios, códigos, tamaños y rutas inválidas sin alterar el borrador', () => {
  for (const [campo, valor] of [
    ['siteUrl', 'javascript:alert(1)'], ['google', 'codigo invalido'], ['bing', '<meta>'],
    ['titulo', 'x'.repeat(71)], ['descripcion', 'x'.repeat(201)],
    ['publicas', '/ruta con espacios'], ['bloqueadas', 'sin-slash'],
    ['publicas', Array(51).fill('/ruta').join('\n')], ['bloqueadas', Array(51).fill('/ruta').join(',')],
  ]) {
    const borrador = Object.freeze({ ...datos, [campo]: valor });
    assert.ok(validarFormularioSeo(borrador).errores.length > 0, campo);
    assert.equal(borrador[campo], valor);
  }
  assert.equal(validarFormularioSeo({ ...datos, descripcion: 'Texto cortado, ' }).descripcionTruncada, true);
  assert.equal(validarFormularioSeo({ ...datos, descripcion: 'Texto completo.' }).descripcionTruncada, false);
});

/** Ejecuta el hook real con estado React mínimo y transporte simulado, sin solicitudes. */
function montarHook({ cargar, guardar, onGuardado }) {
  const estados = [];
  const efectos = [];
  const avisos = [];
  let posicion = 0;
  let montado = false;
  const codigo = ts.transpileModule(readFileSync(new URL('../src/app/hooks/useParametrizacionSeo.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  vm.runInNewContext(codigo, { exports, require: nombre => {
    if (nombre === 'react') return {
      useState: inicial => {
        const indice = posicion++;
        if (!(indice in estados)) estados[indice] = inicial;
        return [estados[indice], valor => { estados[indice] = valor; }];
      },
      useCallback: callback => callback,
      useEffect: efecto => { if (!montado) efectos.push(efecto); },
    };
    if (nombre === 'react-toastify') return { toast: { error: mensaje => avisos.push(['error', mensaje]), success: mensaje => avisos.push(['success', mensaje]) } };
    if (nombre.endsWith('/seoConfigService')) return { obtenerSeoConfigAdmin: cargar, guardarSeoConfig: guardar };
    if (nombre.endsWith('/seoFormulario')) return { aLista, aTexto, validarFormularioSeo };
    throw new Error(`Import inesperado: ${nombre}`);
  } });
  const render = () => { posicion = 0; return exports.useParametrizacionSeo(onGuardado); };
  render();
  montado = true;
  for (const efecto of efectos) efecto();
  return { render, avisos };
}

test('hook SEO carga y guarda por service manteniendo payload, aviso y callback', async () => {
  const config = { siteUrl: 'https://ejemplo.com', seoTitle: 'Marca', seoDescription: 'Descripción', googleVerification: '', bingVerification: '', publicPaths: ['/uno'], disallowPaths: ['/admin'], indexable: true };
  const guardados = [];
  let callbacks = 0;
  const hook = montarHook({ cargar: async () => ({ config, efectiva: config }), guardar: async payload => { guardados.push(payload); return { msg: 'Guardado' }; }, onGuardado: () => callbacks++ });
  await new Promise(resolve => setImmediate(resolve));
  let estado = hook.render();
  assert.equal(estado.loading, false);
  assert.equal(estado.titulo, 'Marca');
  assert.equal(estado.publicas, '/uno');
  estado.setPublicas('/dos, /tres');
  estado = hook.render();
  await estado.guardar();
  assert.deepEqual(JSON.parse(JSON.stringify(guardados)), [{ ...config, publicPaths: ['/dos', '/tres'] }]);
  assert.equal(callbacks, 1);
  assert.equal(hook.render().saving, false);
  assert.deepEqual(hook.avisos, [['success', 'Guardado']]);
});

test('hook SEO libera carga y guardado ante errores y no anuncia éxito', async () => {
  let callbacks = 0;
  const hook = montarHook({ cargar: async () => { throw 'fallo'; }, guardar: async () => { throw 'fallo'; }, onGuardado: () => callbacks++ });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(hook.render().loading, false);
  await hook.render().guardar();
  assert.equal(hook.render().saving, false);
  assert.equal(callbacks, 0);
  assert.deepEqual(hook.avisos.map(([tipo]) => tipo), ['error', 'error']);
});
