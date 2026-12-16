import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { EventEmitter } from 'node:events';

const source = ts.transpileModule(fs.readFileSync('src/app/realtime/usePerfilRealtime.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace('export function ', 'function ');

test('filtra recursos, recarga al reconectar y retira solo sus propios listeners', async () => {
  const socket = new EventEmitter();
  const browser = new EventEmitter();
  let cleanup, pending, calls = 0;
  const unrelated = () => {};
  socket.on('perfil:actualizado', unrelated);
  const context = vm.createContext({
    useRef: (current) => ({ current }), useEffect: (fn) => { cleanup = fn(); },
    getSocket: () => socket, reconectarSocket: () => socket,
    SOCKET_INSTANCE_CREATED_EVENT: 'created',
    window: { addEventListener: browser.on.bind(browser), removeEventListener: browser.off.bind(browser) },
    setTimeout: (fn) => { pending = fn; return 1; }, clearTimeout: () => { pending = undefined; },
  });
  vm.runInContext(source + '\nglobalThis.hook = usePerfilRealtime;', context);
  context.hook(true, async () => { calls++; }, 'cuentas');
  socket.emit('perfil:actualizado', { recurso: 'foto' });
  assert.equal(pending, undefined);
  socket.emit('perfil:actualizado', { recurso: 'cuentas' });
  await pending();
  assert.equal(calls, 1);
  socket.emit('connect');
  await pending();
  assert.equal(calls, 2);
  cleanup();
  assert.equal(pending, undefined);
  assert.equal(socket.listenerCount('perfil:actualizado'), 1);
  assert.equal(socket.listenerCount('connect'), 0);
  assert.equal(browser.listenerCount('created'), 0);
});

test('una rafaga durante una lectura solo programa una recarga posterior', async () => {
  const socket = new EventEmitter();
  let cleanup, scheduled, finish, calls = 0;
  const context = vm.createContext({
    useRef: current => ({ current }), useEffect: fn => { cleanup = fn(); },
    getSocket: () => socket, reconectarSocket: () => socket,
    SOCKET_INSTANCE_CREATED_EVENT: 'created',
    window: { addEventListener() {}, removeEventListener() {} },
    setTimeout: fn => { scheduled = fn; return 1; }, clearTimeout: () => { scheduled = undefined; },
  });
  vm.runInContext(source + '\nglobalThis.hook = usePerfilRealtime;', context);
  context.hook(true, () => { calls++; return new Promise(resolve => { finish = resolve; }); });
  socket.emit('perfil:actualizado', { recurso: 'personal' });
  const first = scheduled(); scheduled = undefined;
  for (let i = 0; i < 20; i++) socket.emit('perfil:actualizado', { recurso: 'personal' });
  assert.equal(calls, 1);
  assert.equal(scheduled, undefined);
  finish(); await first;
  assert.equal(typeof scheduled, 'function');
  const second = scheduled(); scheduled = undefined;
  assert.equal(calls, 2);
  cleanup(); finish(); await second;
  assert.equal(scheduled, undefined);
});
