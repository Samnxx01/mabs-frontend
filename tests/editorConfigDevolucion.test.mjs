import test from 'node:test';
import assert from 'node:assert/strict';
import { montarHookPuro } from './helpers/montarHookPuro.mjs';

const inicial = { habilitado: false, diasMaxEsperaNotaCredito: 5, plazoMaximoDiasPorDefecto: 30,
  exigeNotaCreditoParaCerrar: false, metodoCosto: 'COSTO_ORIGEN', toleranciaConciliacionNc: 0 };
const montar = (onGuardar = async () => true) => {
  const avisos = [];
  const hook = montarHookPuro(new URL('../src/app/hooks/compras/useEditorConfigGeneralDevolucion.ts', import.meta.url),
    'useEditorConfigGeneralDevolucion', { config: inicial, onGuardar }, {
      'react-toastify': { toast: { info: mensaje => avisos.push(mensaje) } },
    });
  hook.render();
  return { ...hook, avisos };
};

test('una configuracion remota actualiza un editor sin cambios locales', async () => {
  const h = montar();
  h.render({ config: { ...inicial, habilitado: true } });
  assert.equal((await h.asentar()).valores.habilitado, true);
  assert.equal(h.avisos.length, 0);
});

test('un evento remoto conserva el borrador y muestra aviso de conflicto', async () => {
  const h = montar();
  h.render().cambiarDiasEspera('12');
  h.render({ config: { ...inicial, diasMaxEsperaNotaCredito: 7 } });
  assert.equal((await h.asentar()).valores.diasMaxEsperaNotaCredito, 12);
  assert.equal(h.avisos.length, 1);
});

test('un guardado fallido mantiene las modificaciones pendientes ante una recarga', async () => {
  const h = montar(async () => false);
  h.render().cambiarDiasEspera('12');
  await h.render().guardar();
  h.render({ config: { ...inicial, diasMaxEsperaNotaCredito: 7 } });
  assert.equal((await h.asentar()).valores.diasMaxEsperaNotaCredito, 12);
});

test('editar durante el guardado no pierde la nueva modificacion cuando llega el socket de ese guardado', async () => {
  let resolver;
  const pendiente = new Promise(resolve => { resolver = resolve; });
  const h = montar(() => pendiente);
  h.render().cambiarDiasEspera('12');
  const guardado = h.render().guardar();
  h.render().cambiarDiasEspera('14');
  resolver(true); await guardado;
  h.render({ config: { ...inicial, diasMaxEsperaNotaCredito: 12 } });
  assert.equal((await h.asentar()).valores.diasMaxEsperaNotaCredito, 14);
});
