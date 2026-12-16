import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function fuente(file, nombre) {
  return ts.transpileModule(fs.readFileSync(`src/app/hooks/perfil/${file}.ts`, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/^import .*;\r?\n/gm, '').replace('export function ', 'function ')
    .replace(/import\.meta\.env/g, '({})') + `\nglobalThis.hook = ${nombre};`;
}

test('los cinco catalogos arrancan juntos y no actualizan un formulario desmontado', async () => {
  const efectos = [], pendientes = [], cambios = [];
  const consultar = () => new Promise(resolve => pendientes.push(resolve));
  const context = vm.createContext({
    useState: initial => [initial, value => cambios.push(value)], useEffect: fn => efectos.push(fn),
    React: { useMemo: fn => fn(), useRef: () => ({ current: null }) },
    getPerfilSeguridadTipoDocumentos: consultar, getPerfilSeguridadListarTipoGenero: consultar,
    getPerfilSeguridadListarTipoNacionalidad: consultar, getPerfilSeguridadListarTipoPrefijo: consultar,
    getSeguridadListarPaisesDepartamentosCiudades: consultar,
  });
  vm.runInContext(fuente('usePerfilClienteForm', 'usePerfilClienteForm'), context);
  context.hook({});
  const cleanup = efectos[0]();
  assert.equal(pendientes.length, 5, 'no espera cada HTTP para iniciar el siguiente');
  cleanup();
  pendientes.forEach(resolve => resolve({ ok: true }));
  await new Promise(setImmediate);
  assert.equal(cambios.length, 0);
});

test('guardar una cuenta recarga cuentas y conserva los catalogos ya cargados', async () => {
  const llamadas = [];
  const context = vm.createContext({
    useState: initial => [initial, () => {}], useMemo: fn => fn(), useEffect() {}, usePerfilRealtime() {},
    EMPTY_FORM: { nombre_titular: 'Ana', numero_documento: '123', banco: 'Banco', banco_ref: '',
      banco_codigo: '', numero_cuenta: '12345678', correo_titular: '', telefono_titular: '', tipo_documento: '' },
    API_BASE_URL: '/api', toast: { success() {}, error() {} },
    getApi: async () => { llamadas.push('guardar'); return { ok: true }; },
    getPerfilSeguridadCuentaBancaria: async () => { llamadas.push('cuentas'); return { ok: true, cuentas: [] }; },
    getPerfilSeguridadTipoDocumentos: () => { throw Error('catalogo innecesario'); },
    getPerfilSeguridadListarTipoCuentaBancaria: () => { throw Error('catalogo innecesario'); },
    getPerfilSeguridadListarBancosCatalogo: () => { throw Error('catalogo innecesario'); },
    console: { error() {} },
  });
  vm.runInContext(fuente('useCuentaBancariaForm', 'useCuentaBancariaForm'), context);
  await context.hook({}).handleSubmit();
  assert.deepEqual(llamadas, ['guardar', 'cuentas']);
});
