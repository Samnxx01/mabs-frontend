import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const fuente = readFileSync(new URL('../src/app/socket/socketService.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(fuente.replaceAll('import.meta.env', 'entorno'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

test('renueva la credencial al reconectar y cancela el reintento tras cerrar sesión', () => {
  let token = 'primero', intentos = 0, instancias = 0, reintento, autenticar;
  const eventos = {};
  const cliente = {
    connected: false,
    connect() { intentos++; },
    disconnect() { this.connected = false; },
    on(evento, fn) { eventos[evento] = fn; },
  };
  const dependencias = {
    'socket.io-client': { io: (_, opciones) => {
      instancias++;
      autenticar = opciones.auth;
      return cliente;
    } },
    '@/app/realtime/dataRealtime': { observarDatosRealtime: s => assert.equal(s, cliente) },
    '@/app/services/sesionService': { getAuthToken: () => token, AUTH_COOKIE_MODE: false },
  };
  const api = {};
  runInNewContext(outputText, {
    exports: api, require: nombre => dependencias[nombre],
    entorno: { VITE_SOCKET_URL: 'http://localhost' }, CustomEvent: class {},
    window: { dispatchEvent() {} },
    setTimeout(fn) { reintento = fn; return 1; },
    clearTimeout() { reintento = undefined; },
  });
  assert.equal(api.conectarSocket(), cliente);
  autenticar(datos => assert.equal(datos.token, 'primero'));
  token = 'renovado';
  assert.equal(api.reconectarSocket(), cliente);
  autenticar(datos => assert.equal(datos.token, 'renovado'));
  assert.equal(instancias, 1);
  assert.equal(intentos, 1);
  eventos.connect();
  eventos.disconnect('io server disconnect');
  token = null;
  reintento();
  assert.equal(intentos, 1);
  api.desconectadoUsu();
  assert.equal(api.reconectarSocket(), null);
  assert.equal(api.getSocket(), null);
});
