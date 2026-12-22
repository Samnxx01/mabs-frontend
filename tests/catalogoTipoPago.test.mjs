import test from 'node:test';
import assert from 'node:assert/strict';
import { tiposParaBeneficio, opcionesTipoPago } from '../src/app/application/membresia/catalogoTipoPago.ts';

test('muestra todo el catalogo activo por duracion y deja sin seleccionar lo que no tiene duracion', () => {
  const opciones = opcionesTipoPago([
    { codigo: 'MENSUAL', nombre: 'Mensual', duracionHoras: 720 },
    { codigo: 'LIBRE', nombre: 'Libre', duracionHoras: null },
    { codigo: 'INACTIVO', nombre: 'Viejo', duracionHoras: 24, estado: false },
    { codigo: 'MINUTOS', nombre: 'Prueba', duracionHoras: 5 / 60 },
  ], horas => `${Math.round(horas * 60)} min`);
  assert.deepEqual(opciones, [
    { codigo: 'MINUTOS', disponible: true, etiqueta: 'Prueba · 5 min' },
    { codigo: 'MENSUAL', disponible: true, etiqueta: 'Mensual · 43200 min' },
    { codigo: 'LIBRE', disponible: false, etiqueta: 'Libre · sin duración' },
  ]);
});

test('el beneficio limita las opciones al rango admitido', () => {
  const tipos = [null, 0.25, 0.5, 720, 87600, 87601].map(duracionHoras => ({
    nombre: String(duracionHoras), codigo: String(duracionHoras), duracionHoras,
  }));
  assert.deepEqual(tiposParaBeneficio(tipos, String).filter(t => t.disponible).map(t => t.duracion), [0.5, 720, 87600]);
});
