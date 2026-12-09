import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoEfectivo, porcentajeColeccion, porcentajeEjecucion } from '../src/app/presentation/pages/admin/hooks/seguimientoReplica.ts';

const col = (extra = {}) => ({ nombre: 'a', estado: 'PENDIENTE', revisados: 0, totalOrigen: null, copiados: 0, error: null, inicio: null, fin: null, ...extra });
const run = (colecciones, extra = {}) => ({ runId: 'r', estado: 'EN_CURSO', conexiones: [{ colecciones }], ...extra });

test('porcentaje de una colección: pendiente 0, ok 100 y en curso proporcional sin llegar a 100', () => {
  assert.equal(porcentajeColeccion(col()), 0);
  assert.equal(porcentajeColeccion(col({ estado: 'OK' })), 100);
  assert.equal(porcentajeColeccion(col({ estado: 'EN_CURSO', revisados: 50, totalOrigen: 200 })), 25);
  assert.equal(porcentajeColeccion(col({ estado: 'EN_CURSO', revisados: 500, totalOrigen: 200 })), 99);
  assert.equal(porcentajeColeccion(col({ estado: 'EN_CURSO', revisados: 5, totalOrigen: null })), 0);
  assert.equal(porcentajeColeccion(col({ estado: 'EN_CURSO', revisados: 5, totalOrigen: 0 })), 0);
});

test('porcentaje global: promedio de las colecciones; sin colecciones depende de si terminó', () => {
  assert.equal(porcentajeEjecucion(run([col({ estado: 'OK' }), col({ estado: 'PENDIENTE' })])), 50);
  assert.equal(porcentajeEjecucion(run([])), 0);
  assert.equal(porcentajeEjecucion(run([], { estado: 'OK' })), 100);
});

test('una corrida guardada «en curso» que no está viva se muestra como interrumpida', () => {
  assert.equal(estadoEfectivo(run([]), true), 'EN_CURSO');
  assert.equal(estadoEfectivo(run([]), false), 'INTERRUMPIDA');
  assert.equal(estadoEfectivo(run([], { estado: 'PARCIAL' }), false), 'PARCIAL');
});
