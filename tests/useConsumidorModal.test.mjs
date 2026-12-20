// Cada modal de Pipeline B se asocia con una vista guardada en la base solo mientras está abierto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compilar = (archivo) => ts.transpileModule(fs.readFileSync(archivo, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm, '').replace(/export /g, '');

const VISTA = '/admin/multi-nivel/parametros-ventas/dashboard-ventas';
const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

function montar({ rutas, falla = false, abierto = true }) {
  const registros = [], sincronizaciones = [], estados = [];
  let limpiar;
  const ctx = vm.createContext({
    Error, // el mismo constructor del test, para que instanceof funcione dentro del contexto
    useState: (inicial) => [inicial, (v) => estados.push(v)],
    useEffect: (fn) => { limpiar = fn(); },
    leerRutasAutorizadas: async () => rutas,
    registrarConsumidor: (componente, ruta) => { registros.push([componente, ruta]); return () => registros.push(['liberado', componente]); },
    prepararAccionRuta: async (vista, componente) => {
      sincronizaciones.push([vista, componente]);
      if (falla) throw Error('sin accion');
    },
  });
  // La resolución de vistas es la real: compara el path tal como está guardado.
  vm.runInContext(compilar('src/app/services/compras/vistasConfigDevolucion.ts'), ctx);
  vm.runInContext(compilar('src/app/hooks/comisiones/useConsumidorModal.ts') + '\nglobalThis.hook=useConsumidorModal;', ctx);
  ctx.hook('PipelineBReencolarModal', abierto);
  return { registros, sincronizaciones, estados, cerrar: () => limpiar?.() };
}

// El árbol del panel llega recortado: el valor que compara el backend es pathGuardado.
const tablero = { path: 'dashboard-ventas', pathGuardado: VISTA, component: 'DashboardPipelineBComision' };

test('usa la ruta guardada del tablero cuando el modal no tiene una propia', async () => {
  const m = montar({ rutas: [tablero] });
  await flush();
  assert.deepEqual(m.registros, [['PipelineBReencolarModal', VISTA]]);
  assert.deepEqual(m.sincronizaciones, [[VISTA, 'DashboardPipelineBComision']]);
  m.cerrar();
  assert.deepEqual(m.registros.at(-1), ['liberado', 'PipelineBReencolarModal']);
});

test('prefiere la ruta propia del modal si esta registrada', async () => {
  const propia = { path: '/admin/pipeline-b/reencolar', component: 'PipelineBReencolarModal' };
  const m = montar({ rutas: [tablero, propia] });
  await flush();
  assert.deepEqual(m.sincronizaciones, [['/admin/pipeline-b/reencolar', 'PipelineBReencolarModal']]);
});

test('cerrado no registra ni consulta, y un fallo al sincronizar solo avisa', async () => {
  const cerrado = montar({ rutas: [tablero], abierto: false });
  await flush();
  assert.deepEqual([cerrado.registros, cerrado.sincronizaciones], [[], []]);
  const fallido = montar({ rutas: [tablero], falla: true });
  await flush();
  assert.deepEqual(JSON.parse(JSON.stringify(fallido.estados)), [{ listo: true, aviso: 'sin accion' }]);
});
