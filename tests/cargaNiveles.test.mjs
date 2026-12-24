import test from 'node:test';
import assert from 'node:assert/strict';
import { crearCoordinadorNiveles } from '../src/app/presentation/pages/admin/ParametrizacionGenyProcent/hooks/coordinadorCargaNiveles.ts';

test('ráfaga durante una consulta produce una sola relectura sin solapar solicitudes', async () => {
  const espera = Promise.withResolvers();
  let veces = 0;
  const c = crearCoordinadorNiveles(async () => { veces++; await espera.promise; });
  c.activar();
  const carga = c.cargar();
  for (let i = 0; i < 20; i++) assert.equal(c.cargar(), carga);
  assert.equal(veces, 1);
  espera.resolve();
  await carga;
  assert.equal(veces, 2);
});

test('cambiar de rama descarta resultado y recarga pendiente de la anterior', async () => {
  const espera = Promise.withResolvers();
  const salidas = [];
  let veces = 0;
  const anterior = crearCoordinadorNiveles(async vigente => {
    veces++;
    await espera.promise;
    if (vigente()) salidas.push('A');
  });
  const detener = anterior.activar();
  const lectura = anterior.cargar();
  anterior.cargar();
  detener();
  const siguiente = crearCoordinadorNiveles(async vigente => { if (vigente()) salidas.push('B'); });
  siguiente.activar();
  await siguiente.cargar();
  espera.resolve();
  await lectura;
  await anterior.cargar();
  assert.deepEqual(salidas, ['B']);
  assert.equal(veces, 1);
});

test('al reactivar la vista una lectura antigua no libera la nueva', async () => {
  const primera = Promise.withResolvers();
  const segunda = Promise.withResolvers();
  let veces = 0;
  const salidas = [];
  const c = crearCoordinadorNiveles(async vigente => {
    const n = ++veces;
    await (n === 1 ? primera : segunda).promise;
    if (vigente()) salidas.push(n);
  });
  const parar = c.activar();
  const vieja = c.cargar();
  parar();
  c.activar();
  const nueva = c.cargar();
  primera.resolve();
  await vieja;
  assert.equal(c.cargar(), nueva);
  segunda.resolve();
  await nueva;
  assert.deepEqual(salidas, [2, 3]);
});
