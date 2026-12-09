import test from 'node:test';
import assert from 'node:assert/strict';
import {
  esConexionProductivaUi, nombreBackupSugerido, opcionesDestino, validarDestinosUi, vistaPreviaDestino,
} from '../src/app/presentation/pages/admin/hooks/destinosReplicaCron.ts';

const configs = [
  { iud: 'prod', poolName: 'Server-mabs', dbName: 'Mabs-Productions' },
  { iud: 'dev', poolName: 'Server', dbName: 'pruebas-Mabs-Desarrollo' },
  { iud: 'qa', poolName: 'QA', dbName: 'Mabs-QA' },
];
const par = (extra = {}) => ({ origenId: 'prod', destinoId: 'dev', backupDbName: 'Mabs-Productions-replica', ...extra });

test('detecta conexiones productivas por el nombre de su base', () => {
  assert.equal(esConexionProductivaUi(configs[0]), true);
  assert.equal(esConexionProductivaUi(configs[1]), false);
});

test('las opciones de destino excluyen el origen y las conexiones productivas', () => {
  assert.deepEqual(opcionesDestino(configs, 'dev').map((c) => c.iud), ['qa']);
  assert.deepEqual(opcionesDestino(configs, 'prod').map((c) => c.iud), ['dev', 'qa']);
});

test('sugiere un nombre de backup con caracteres válidos y arma la vista previa', () => {
  assert.equal(nombreBackupSugerido('Mabs Productions.v2'), 'Mabs-Productions-v2-replica');
  assert.match(vistaPreviaDestino(par(), configs), /Server-mabs \/ Mabs-Productions \(solo lectura\) → cluster de «Server» \/ BD nueva «Mabs-Productions-replica»/);
  assert.equal(vistaPreviaDestino(par({ backupDbName: ' ' }), configs), null);
});

test('una selección correcta es válida', () => {
  assert.equal(validarDestinosUi([par()], configs).valido, true);
});

test('marca origen, destino y nombre inválidos', () => {
  const r = validarDestinosUi([
    par({ origenId: '' }),
    par({ origenId: 'dev', destinoId: 'prod' }),
    par({ origenId: 'qa', backupDbName: 'copia prod' }),
    par({ origenId: 'dev', destinoId: 'qa', backupDbName: 'mabs-qa' }),
    par({ origenId: 'dev', destinoId: 'qa', backupDbName: 'admin' }),
  ], configs);
  assert.equal(r.valido, false);
  assert.match(r.errores[0].origen, /Elige/);
  assert.match(r.errores[1].destino, /productiva/);
  assert.match(r.errores[2].nombre, /caracteres/);
  assert.match(r.errores[3].nombre, /registrada/);
  assert.match(r.errores[4].nombre, /reservada/);
});

test('rechaza orígenes repetidos', () => {
  const r = validarDestinosUi([par(), par({ backupDbName: 'otra-copia' })], configs);
  assert.equal(r.valido, false);
  assert.match(r.errores[1].origen, /ya tiene un destino/);
  assert.match(r.global, /repetidos/);
});
