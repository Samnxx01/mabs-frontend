import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  fileName: file, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm, '').replace(/export /g, '');
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

function montar({ completo = false, diferido = true } = {}) {
  const states = [], refs = [], memos = [], effects = [], requests = [], errors = [], saved = [];
  let si = 0, ri = 0, mi = 0, ei = 0, resolveSave;
  const catalogo = id => ({ tenantGlobal: id, tenantAsignacion: { id: `herencia-${id}`, vistas: [`vista-${id}`], acciones: ['get'] },
    reglaGlobal: { total: 1 }, usuarios: [], vistas: [], acciones: [] });
  const memo = (fn, deps) => {
    const i = mi++, old = memos[i];
    if (old && deps.every((value, j) => Object.is(value, old.deps[j]))) return old.value;
    return (memos[i] = { deps, value: fn() }).value;
  };
  const ctx = vm.createContext({
    useState(initial) {
      const i = si++;
      if (!(i in states)) {
        states[i] = { value: typeof initial === 'function' ? initial() : initial };
        states[i].set = value => { states[i].value = typeof value === 'function' ? value(states[i].value) : value; };
      }
      return [states[i].value, states[i].set];
    },
    useRef(initial) { return refs[ri++] ||= { current: initial }; },
    useMemo: memo, useCallback: (fn, deps) => memo(() => fn, deps),
    useEffect(fn, deps) {
      const i = ei++, old = effects[i];
      if (old && deps.every((value, j) => Object.is(value, old.deps[j]))) return;
      old?.cleanup?.(); effects[i] = { deps, cleanup: fn() };
    },
    getTenants: async () => ({ data: completo ? [{ id: 'a' }] : [] }),
    getCatalogo: id => {
      if (!diferido) return Promise.resolve({ data: catalogo(id) });
      return new Promise((resolve, reject) => requests.push({ id, resolve, reject }));
    },
    useCambiosHerenciaGlobal() {},
    postApi: (...args) => { saved.push(args); return new Promise(resolve => { resolveSave = resolve; }); },
    toast: { error: message => errors.push(message), success() {} },
  });
  vm.runInContext(compile('src/app/hooks/admin/useCatalogosHerenciaGlobal.ts') + '\n' +
    (completo ? compile('src/app/hooks/admin/useHerenciaGlobalRegla.ts') : '') +
    `\nglobalThis.hook = ${completo ? 'useHerenciaGlobalRegla' : 'useCatalogosHerenciaGlobal'};`, ctx);
  const select = () => {};
  return { requests, errors, saved, resolveSave: () => resolveSave(),
    render(id = '') { si = ri = mi = ei = 0; return completo ? ctx.hook() : ctx.hook(id, select); },
    async asentar(id = '') { let value; for (let i = 0; i < 6; i++) { value = this.render(id); await flush(); } return value; },
    desmontar() { effects.forEach(effect => effect.cleanup?.()); },
  };
}

test('al cambiar de tenant una respuesta atrasada no sustituye el catalogo actual', async () => {
  const m = montar(); m.render('a'); m.render('b');
  m.requests[1].resolve({ data: { tenantGlobal: 'id-interno-b' } }); await flush();
  assert.equal(m.render('b').catalogo.tenantGlobal, 'id-interno-b');
  m.requests[0].resolve({ data: { tenantGlobal: 'a' } }); await flush();
  assert.equal(m.render('b').catalogo.tenantGlobal, 'id-interno-b');
  assert.equal(m.render('b').loadingCatalogo, false);
});

test('la ultima recarga del mismo tenant prevalece y no deja el indicador atascado', async () => {
  const m = montar(); const hook = m.render('a');
  const second = hook.cargarCatalogo('a');
  m.requests[1].resolve({ data: { tenantGlobal: 'a', revision: 2 } }); await second;
  m.requests[0].resolve({ data: { tenantGlobal: 'a', revision: 1 } }); await flush();
  assert.equal(m.render('a').catalogo.revision, 2);
  assert.equal(m.render('a').loadingCatalogo, false);
});

test('desmontar o cambiar de tenant descarta errores y cargas fuera de vigencia', async () => {
  const m = montar(); const hook = m.render('a'); m.render('b');
  assert.equal(await hook.cargarCatalogo('a'), null);
  assert.equal(m.requests.length, 2);
  m.desmontar(); m.requests.forEach(request => request.reject(Error('obsoleto'))); await flush();
  assert.equal(m.errors.length, 0);
});

test('la autoseleccion y el cuerpo de guardado por tenant mantienen su contrato', async () => {
  const m = montar({ completo: true, diferido: false }); const hook = await m.asentar();
  assert.equal(hook.tenantId, 'a');
  const save = hook.guardar(); m.resolveSave(); await save;
  const [id, modo, usuario, vistas, acciones] = m.saved[0];
  assert.deepEqual([id, modo, usuario, [...vistas], [...acciones]], ['a', 'TENANT', '', ['vista-a'], ['get']]);
});

test('terminar un guardado del tenant anterior no borra la seleccion del tenant nuevo', async () => {
  const m = montar({ completo: true, diferido: false }); let hook = await m.asentar();
  const save = hook.guardar(); hook.setTenantId('b'); hook = await m.asentar();
  hook.setVistasSel(new Set(['edicion-b'])); await m.asentar();
  m.resolveSave(); await save;
  assert.equal(m.render().tenantId, 'b');
  assert.deepEqual([...m.render().vistasSel], ['edicion-b']);
});
