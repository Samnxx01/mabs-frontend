import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function montar(archivo, nombre, servicios) {
  const efectos = [], cambios = [], errores = [];
  const React = {
    useState(inicial) { return [inicial, valor => cambios.push(valor)]; },
    useCallback: fn => fn, useRef: current => ({ current }), useMemo: fn => fn(),
    useEffect(fn) { efectos.push(fn); },
  };
  const ctx = vm.createContext({
    ...React, React, ...servicios, toast: { error: e => errores.push(e), success() {} },
    todayInputValue: () => '2026-01-01', toMonedaDraft: () => ({}), useRealtimeConnectionStatus: () => true,
  });
  const fuente = ts.transpileModule(readFileSync(archivo, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/^import .*;$/gm, '').replace(/^export /gm, '');
  vm.runInContext(fuente + '\nglobalThis.hook = ' + nombre, ctx);
  const vista = ctx.hook({ config: { monedaInventario: { monedaBase: 'COP', monedaCompra: 'USD' } } });
  const limpiezas = efectos.map(efecto => efecto()).filter(Boolean);
  return { vista, cambios, errores, desmontar: () => limpiezas.forEach(fn => fn()) };
}

const terminar = () => new Promise(resolve => setImmediate(resolve));

test('Historial cliente conserva el cambio por socket si la primera carga finaliza después', async () => {
  let evento;
  const lecturas = [];
  const m = montar('src/app/hooks/publicas/useHistorialPedidosCliente.ts','useHistorialPedidosCliente',{
    carritoService: { listarMisPedidos: () => new Promise(resolve => lecturas.push(resolve)) },
    usePedidosAprobadosRealtime: fn => { evento = fn; },
  });
  const recarga = evento({ scopes: ['seguimiento-cliente'] });
  lecturas[1]({ data: ['vigente'] });
  await recarga;
  lecturas[0]({ data: ['viejo'] });
  await terminar();
  assert.deepEqual(m.cambios, [true, ['vigente'], false]);
  const pendiente = m.vista.cargar({ silencioso: true });
  m.desmontar();
  lecturas[2]({ data: ['obsoleto'] });
  await pendiente;
  assert.deepEqual(m.cambios, [true, ['vigente'], false]);
});

test('TRM conserva el historial tras guardar y las monedas tras sincronizar ante respuestas tardías', async () => {
  const lecturas = [];
  let resolverMonedas;
  const m = montar('src/app/presentation/pages/admin/components/hooks/useInventarioTrmConfiguracionTab.ts',
    'useInventarioTrmConfiguracionTab', {
      inventarioService: {
        listarTrmHistorico: () => new Promise(resolve => lecturas.push(resolve)),
        listarMonedasCop: () => new Promise(resolve => { resolverMonedas = resolve; }),
        sincronizarMonedasInventory: async () => ['nuevas'],
        guardarTrmHistorico: async () => ({}),
      },
    });
  await m.vista.sincronizarMonedasInventory();
  const guardado = m.vista.guardarTrm();
  await terminar();
  lecturas[1]([{ estado: 'ACTIVA', valor: 4200 }]);
  await guardado;
  assert.ok(m.cambios.includes('4200'));
  const cantidad = m.cambios.length;
  lecturas[0]([{ estado: 'ACTIVA', valor: 3000 }]);
  resolverMonedas(['viejas']);
  await terminar();
  assert.equal(m.cambios.length, cantidad);
  assert.deepEqual(m.errores, []);
  m.desmontar();
});
