import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { EventEmitter } from 'node:events';

const source = ts.transpileModule(fs.readFileSync('src/app/realtime/useCarritoRealtime.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace('export function ', 'function ');

test('socket agrupa rafagas, refresca al reconectar y retira sus listeners al desmontar', async () => {
  const socket = new EventEmitter(), browser = new EventEmitter();
  let cleanup, scheduled, finish, calls = 0;
  socket.on('carrito:actualizado', () => {});
  const ctx = vm.createContext({
    useRef: current => ({ current }), useEffect: fn => { cleanup = fn(); },
    getSocket: () => socket, reconectarSocket: () => socket,
    SOCKET_INSTANCE_CREATED_EVENT: 'created',
    window: { addEventListener: browser.on.bind(browser), removeEventListener: browser.off.bind(browser) },
    setTimeout: fn => { scheduled = fn; return 1; }, clearTimeout: () => { scheduled = undefined; },
  });
  vm.runInContext(source + '\nglobalThis.hook = useCarritoRealtime;', ctx);
  ctx.hook(() => { calls++; return new Promise(resolve => { finish = resolve; }); });
  socket.emit('carrito:actualizado');
  const first = scheduled(); scheduled = undefined;
  for (let i = 0; i < 20; i++) socket.emit('carrito:actualizado');
  assert.equal(calls, 1); assert.equal(scheduled, undefined);
  finish(); await first;
  const second = scheduled(); scheduled = undefined;
  assert.equal(calls, 2); finish(); await second;
  socket.emit('connect'); assert.equal(typeof scheduled, 'function');
  cleanup();
  assert.equal(scheduled, undefined);
  assert.equal(socket.listenerCount('carrito:actualizado'), 1);
  assert.equal(socket.listenerCount('connect'), 0);
  assert.equal(browser.listenerCount('created'), 0);
});
