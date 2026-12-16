import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function montar() {
  const states = [], effects = [], pendientes = [], liberadas = [];
  let cursor = 0, effectIndex = 0, previewId = 0, realtime;
  const ctx = vm.createContext({
    useState(initial) { const i = cursor++; if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useEffect(fn, deps) {
      const i = effectIndex++, old = effects[i];
      if (old && deps.every((value, j) => Object.is(value, old.deps[j]))) return;
      old?.cleanup?.(); effects[i] = { deps, cleanup: fn() };
    },
    getProfileImageBlobUrl: () => new Promise(resolve => pendientes.push(resolve)),
    URL: { createObjectURL: () => `blob:preview-${++previewId}`, revokeObjectURL: url => liberadas.push(url) },
    usePerfilRealtime: (_, callback) => { realtime = callback; },
    toast: { success() {}, error() {} }, console: { error() {} },
  });
  const code = ts.transpileModule(fs.readFileSync('src/app/hooks/perfil/usePerfilFoto.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(code + '\nglobalThis.hook = usePerfilFoto;', ctx);
  return {
    pendientes, liberadas, realtime: () => realtime(),
    render(id = 'u1', enabled = true) { cursor = effectIndex = 0; return ctx.hook(enabled, id); },
    desmontar() { effects.forEach(effect => effect.cleanup?.()); },
  };
}
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

test('el cambio de usuario descarta y libera la imagen pendiente de la sesion anterior', async () => {
  const m = montar(); m.render('u1'); m.render('u2');
  m.pendientes[1]('blob:u2'); await flush();
  m.pendientes[0]('blob:u1'); await flush();
  assert.equal(m.render('u2').profileImageBlobUrl, 'blob:u2');
  assert.deepEqual(m.liberadas, ['blob:u1']);
  m.desmontar(); assert.deepEqual(m.liberadas, ['blob:u1', 'blob:u2']);
});

test('realtime renueva la foto y las vistas previas liberan sus recursos', async () => {
  const m = montar(); m.render(); m.pendientes[0]('blob:foto'); await flush();
  await m.realtime(); m.render();
  assert.deepEqual(m.liberadas, ['blob:foto']);
  m.render().handleFileSelect({ target: { files: [{}] } }); m.render();
  m.render().handleFileSelect({ target: { files: [{}] } }); m.render();
  assert.equal(m.liberadas.includes('blob:preview-1'), true);
  m.render().handleDeletePhoto(); m.render();
  assert.equal(m.liberadas.includes('blob:preview-2'), true);
  m.desmontar(); m.pendientes[1]('blob:tardia'); await flush();
  assert.equal(m.liberadas.includes('blob:tardia'), true);
});
