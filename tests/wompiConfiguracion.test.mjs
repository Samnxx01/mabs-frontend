import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const compile = path => ts.transpileModule(fs.readFileSync(path, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export /g, '').replace(/import\.meta\.env/g, '({})');

test('normaliza metodos antiguos y permite vaciar una seleccion anterior', () => {
  const ctx = vm.createContext({});
  vm.runInContext(compile('src/app/services/enlaceVentaConfigService.ts') + '\nglobalThis.normalizar = normalizarMetodosEnlaceVenta;', ctx);
  assert.deepEqual([...ctx.normalizar({ metodoPago: 'NEQUI' })], ['NEQUI']);
  assert.deepEqual([...ctx.normalizar({ metodoPago: 'NEQUI', metodosPago: [] })], []);
  assert.deepEqual([...ctx.normalizar({ metodosPago: ['NEQUI', 'PSE', 'NEQUI'] })], ['NEQUI', 'PSE']);
});

test('el formulario permite multiples metodos y guardar sin ninguno', async () => {
  const states = [], effects = [], saved = [];
  let cursor = 0;
  const config = { tipoPago: 'MENSUAL', vigenciaAtribucionId: 'v', tipoProducto: '', metodoPago: '', metodosPago: [], monedaId: 'm', reglaContable: '' };
  const catalogos = { tiposPago: [{ valor: 'MENSUAL' }], vigencias: [{ valor: 'v' }], tiposProducto: [],
    monedas: [{ valor: 'm' }], reglasContables: [], metodosPago: [{ valor: 'NEQUI' }, { valor: 'PSE' }] };
  const ctx = vm.createContext({
    useState: initial => { const i = cursor++; if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useEffect: fn => effects.push(fn), useParametrizacionRealtime() {},
    consultarEnlaceVentaConfig: async () => ({ configuracion: config, catalogos }),
    guardarEnlaceVentaConfig: async body => saved.push(body), toast: { success() {}, error() {} },
  });
  vm.runInContext(compile('src/app/hooks/perfil/useEnlaceVentaParametrizacion.ts') + '\nglobalThis.hook = useEnlaceVentaParametrizacion;', ctx);
  const render = () => { cursor = 0; return ctx.hook(true, () => {}); };
  render(); effects[0](); await new Promise(setImmediate);
  render().alternarMetodo('NEQUI', true); render().alternarMetodo('PSE', true);
  assert.equal(render().invalido, false);
  await render().guardar();
  assert.deepEqual([...saved[0].metodosPago], ['NEQUI', 'PSE']);
  render().cambiarMetodos([]); assert.equal(render().invalido, false);
  await render().guardar(); assert.equal(saved[1].metodosPago.length, 0);
});

test('el plazo configurado usa tiempo transcurrido y no el numero de consultas', () => {
  const ctx = vm.createContext({});
  vm.runInContext(compile('src/app/utils/wompiMonitoreo.ts') + '\nglobalThis.api = { actualizarPlazoWompi, plazoWompiAgotado, intervaloPlazoWompi };', ctx);
  const plazo = { inicio: null, duracion: null };
  assert.equal(ctx.api.plazoWompiAgotado(plazo, 80, 80, 0), true);
  ctx.api.actualizarPlazoWompi(plazo, { configurado: true, esperaConfirmacionMs: 86400000 }, 1000);
  assert.equal(ctx.api.plazoWompiAgotado(plazo, 800, 80, 2000), false);
  assert.equal(ctx.api.plazoWompiAgotado(plazo, 0, 80, 86401000), true);
  assert.equal(ctx.api.intervaloPlazoWompi(plazo, 4000, 86400000), 1000);
});
