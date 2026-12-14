import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarPantalla } from './helpers/montarConRed.mjs';
import { montar } from './helpers/montarComponente.mjs';

const Pantalla = await cargarPantalla('src/app/presentation/pages/admin/ParametrizacionSeo.tsx');
const config = { siteUrl: 'https://ejemplo.com', seoTitle: 'Titulo', seoDescription: 'Descripcion.', googleVerification: 'codigo', bingVerification: '', publicPaths: ['/inicio'], disallowPaths: ['/admin'], indexable: true };

test('SEO carga, edita y guarda el mismo contrato HTTP y cierra tras respuesta exitosa', async () => {
  let guardados = 0;
  const m = montar(Pantalla, { onGuardado: () => { guardados += 1; } }, { red: (url, opciones) => {
    if (url === '/api/seo/configuracion/admin') return { config, efectiva: config };
    assert.equal(url, '/api/seo/configuracion');
    assert.equal(opciones.method, 'PUT');
    assert.deepEqual(opciones.body, { config: { ...config, publicPaths: ['/uno', '/dos', '/tres'] } });
    return { msg: 'Guardado correcto', config };
  } });
  await m.asentar();
  assert.equal(m.uno('Input', (p) => p.id === 'seo-site').value, config.siteUrl);
  m.uno('Textarea', (p) => p.id === 'seo-publicas').onChange({ target: { value: ' /uno, /dos\n/tres ' } });
  await m.asentar();
  m.boton('Guardar SEO').onClick();
  await m.asentar();
  assert.equal(guardados, 1);
  assert.deepEqual(m.toasts, [{ tipo: 'success', mensaje: 'Guardado correcto' }]);
  m.desmontar();
});

test('SEO mantiene el modal abierto y habilita reintentar si falla el guardado', async () => {
  let guardados = 0;
  const m = montar(Pantalla, { onGuardado: () => { guardados += 1; } }, { red: (url) => {
    if (url === '/api/seo/configuracion/admin') return { config };
    throw new Error('Fallo del servidor');
  } });
  await m.asentar();
  m.boton('Guardar SEO').onClick();
  await m.asentar();
  assert.equal(guardados, 0);
  assert.equal(m.boton('Guardar SEO').disabled, false);
  assert.deepEqual(m.toasts, [{ tipo: 'error', mensaje: 'Fallo del servidor' }]);
  m.desmontar();
});
