import test from 'node:test';
import assert from 'node:assert/strict';
import { ANCHO_NODO, acercar, buscarPersona, disponerMapaRed, encuadrar, iniciales, nombrePersona } from '../src/app/application/referidos/mapaRed.ts';

const persona = (id, referidos = [], extra = {}) => ({ usuario: { id, correo: `${id}@x.co` }, nivel: 1, vouchersHistoricos: [], referidos, ...extra });
const base = { conReferidor: true, conInvitar: true, abiertas: new Set(), limites: {} };
const claves = mapa => mapa.nodos.map(nodo => nodo.clave);

test('referidor arriba, el usuario en el centro y las ramas cerradas hasta tocarlas', () => {
  const arbol = [persona('a', [persona('c')]), persona('b')];
  const cerrado = disponerMapaRed(arbol, base);
  assert.deepEqual(claves(cerrado), ['referidor', 'yo', 'yo/a', 'yo/b', 'invitar']);
  assert.equal(cerrado.nodos[0].x, cerrado.nodos[1].x);
  assert.equal(cerrado.enlaces.length, 4);
  const abierto = disponerMapaRed(arbol, { ...base, abiertas: new Set(['yo/a']) });
  assert.ok(claves(abierto).includes('yo/a/c'));
  assert.ok(abierto.alto > cerrado.alto);
});

test('nadie se superpone en una misma fila', () => {
  const arbol = ['a', 'b', 'c'].map(id => persona(id, [1, 2, 3].map(n => persona(id + n))));
  const { nodos, ancho } = disponerMapaRed(arbol, { ...base, abiertas: new Set(['yo/a', 'yo/c']) });
  for (const y of new Set(nodos.map(nodo => nodo.y))) {
    const fila = nodos.filter(nodo => nodo.y === y);
    fila.slice(1).forEach((nodo, i) => assert.ok(nodo.x - fila[i].x >= ANCHO_NODO));
  }
  assert.ok(nodos.every(nodo => nodo.x > 0 && nodo.x < ancho));
});

test('una rama grande se agrupa en +N y se amplia al pedirlo', () => {
  const arbol = Array.from({ length: 20 }, (_, i) => persona('p' + i));
  const mapa = disponerMapaRed(arbol, base);
  assert.equal(mapa.nodos.filter(nodo => nodo.tipo === 'persona').length, 8);
  assert.equal(mapa.nodos.find(nodo => nodo.tipo === 'mas').ocultos, 12);
  assert.equal(disponerMapaRed(arbol, { ...base, limites: { yo: 24 } }).nodos.some(nodo => nodo.tipo === 'mas'), false);
});

test('sin red solo quedan el usuario y la invitacion', () => {
  assert.deepEqual(claves(disponerMapaRed([], { ...base, conReferidor: false })), ['yo', 'invitar']);
  assert.deepEqual(claves(disponerMapaRed([], { ...base, conReferidor: false, conInvitar: false })), ['yo']);
});

test('la persona elegida se conserva al refrescar y desaparece si ya no esta', () => {
  assert.equal(buscarPersona([persona('a', [persona('c')])], 'yo/a/c').usuario.id, 'c');
  assert.equal(buscarPersona([persona('b')], 'yo/a/c'), null);
  assert.equal(buscarPersona([persona('b')], null), null);
});

test('encuadra el mapa y el zoom respeta sus limites', () => {
  const mapa = disponerMapaRed([persona('a')], base);
  const vista = { ancho: 800, alto: 440 };
  const encuadre = encuadrar(mapa, vista);
  assert.ok(encuadre.escala <= 1 && mapa.alto * encuadre.escala <= vista.alto);
  assert.equal(acercar(encuadre, 100, vista).escala, 1.6);
  assert.equal(acercar(encuadre, 0.001, vista).escala, 0.4);
});

test('nombre e iniciales usan el correo cuando falta el nombre', () => {
  assert.equal(nombrePersona(persona('a')), 'a@x.co');
  assert.equal(iniciales('Ana María Ruiz'), 'AM');
  assert.equal(iniciales('lefyireyda@necub.com'), 'L');
});
