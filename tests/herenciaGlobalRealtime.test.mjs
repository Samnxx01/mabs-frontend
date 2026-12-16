import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { EventEmitter } from 'node:events';

test('el refresco de herencia filtra scopes, agrupa eventos durante una consulta y limpia sus listeners', async () => {
  const browser = new EventEmitter();
  let cleanup, timer, finish, calls = 0;
  const ctx = vm.createContext({
    useEffect: fn => { cleanup = fn(); }, GOBERNANZA_BROWSER_EVENT: 'gobernanza', HERENCIA_GLOBAL_BROWSER_EVENT: 'herencia',
    window: { addEventListener: browser.on.bind(browser), removeEventListener: browser.off.bind(browser) },
    setTimeout: fn => { timer = fn; return 1; }, clearTimeout: () => { timer = undefined; },
  });
  const code = ts.transpileModule(fs.readFileSync('src/app/hooks/gobernanza/useCambiosHerenciaGlobal.ts', 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(code + '\nglobalThis.hook = useCambiosHerenciaGlobal;', ctx);
  ctx.hook('tg', id => { assert.equal(id, 'tg'); calls++; return new Promise(resolve => { finish = resolve; }); });
  browser.emit('gobernanza', { detail: { scopes: ['vistas'] } }); assert.equal(timer, undefined);
  browser.emit('herencia'); const first = timer(); timer = undefined;
  for (let i = 0; i < 20; i++) browser.emit('gobernanza', { detail: { scopes: ['reglas'] } });
  assert.equal(calls, 1); assert.equal(timer, undefined);
  finish(); await first;
  const second = timer(); timer = undefined;
  assert.equal(calls, 2);
  cleanup(); finish(); await second;
  assert.equal(timer, undefined); assert.equal(browser.listenerCount('herencia'), 0);
  assert.equal(browser.listenerCount('gobernanza'), 0);
});
