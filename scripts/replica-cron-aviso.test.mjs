import test from 'node:test';
import assert from 'node:assert/strict';
import { formatearDuracionReplica, mensajeReplicaCron } from '../src/app/hooks/replicaCronMensajes.ts';

const base = { modo: 'incremental', conexiones: 2, ok: 2, fallidas: 0, duracionMs: 1500, error: false, hora: '2026-12-09T10:00:00Z' };

test('al iniciar avisa con tono informativo y el modo', () => {
  const r = mensajeReplicaCron({ ...base, fase: 'INICIO' });
  assert.equal(r.tipo, 'info');
  assert.match(r.texto, /iniciada \(incremental\)/);
  assert.match(mensajeReplicaCron({ ...base, fase: 'INICIO', modo: 'full' }).texto, /completa/);
});

test('al terminar sin fallos es éxito con conexiones y duración', () => {
  const r = mensajeReplicaCron({ ...base, fase: 'FIN' });
  assert.equal(r.tipo, 'success');
  assert.match(r.texto, /2 conexiones en 2 s/);
});

test('con conexiones fallidas es advertencia y con error general es error', () => {
  assert.equal(mensajeReplicaCron({ ...base, fase: 'FIN', ok: 1, fallidas: 1 }).tipo, 'warning');
  assert.equal(mensajeReplicaCron({ ...base, fase: 'FIN', error: true }).tipo, 'error');
});

test('duración: milisegundos, segundos y minutos; singular de una conexión', () => {
  assert.equal(formatearDuracionReplica(850), '850 ms');
  assert.equal(formatearDuracionReplica(12000), '12 s');
  assert.equal(formatearDuracionReplica(185000), '3 min 5 s');
  assert.match(mensajeReplicaCron({ ...base, fase: 'FIN', conexiones: 1, ok: 1 }).texto, /1 conexión /);
});
