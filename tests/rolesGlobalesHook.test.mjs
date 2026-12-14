import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarPantalla } from './helpers/montarConRed.mjs';
import { montar } from './helpers/montarComponente.mjs';

const Fixture = await cargarPantalla('tests/fixtures/RolesGlobalesHookFixture.tsx');
const roles = [{ iud: 'rol-1', nombreRol: 'AUDITOR', estado: true }];
const estado = (m) => m.uno('div').estado;

test('roles globales reutiliza cache 60s y limpia la entrada al cerrar', async () => {
  const m = montar(Fixture, { open: true }, { red: () => ({ roles }) });
  await m.asentar();
  assert.deepEqual(estado(m).roles, roles);
  estado(m).setNuevoRol('BORRADOR');
  await m.asentar();
  await m.actualizar({ open: false });
  assert.equal(estado(m).nuevoRol, '');
  await m.actualizar({ open: true });
  assert.equal(m.llamadas.length, 1);
  m.desmontar();
});

test('roles globales normaliza nombre y recarga lista tras creacion exitosa', async () => {
  const m = montar(Fixture, { open: true }, { red: () => ({ roles }) });
  await m.asentar();
  estado(m).setNuevoRol(' nuevo rol ');
  await m.asentar();
  await estado(m).handleCrear();
  await m.asentar();
  const escritura = m.llamadas.find((c) => c.args[1].method === 'POST');
  assert.deepEqual(escritura.args[1].body, { rol: 'NUEVO ROL' });
  assert.equal(estado(m).nuevoRol, '');
  assert.equal(m.llamadas.filter((c) => c.args[1].method === 'GET').length, 2);
  m.desmontar();
});

test('roles globales no envia renombrado sin cambios y mantiene error para reintentar', async () => {
  const m = montar(Fixture, { open: true }, { red: (_url, opciones) => {
    if (opciones.method === 'GET') return { roles };
    throw new Error('Renombrado rechazado');
  } });
  await m.asentar();
  estado(m).setEditandoId('rol-1');
  estado(m).setNombreEditado(' AUDITOR ');
  await m.asentar();
  await estado(m).handleGuardarEdicion(roles[0]);
  await m.asentar();
  assert.equal(estado(m).editandoId, null);
  assert.equal(m.llamadas.length, 1);
  estado(m).setEditandoId('rol-1');
  estado(m).setNombreEditado(' nuevo ');
  await m.asentar();
  await estado(m).handleGuardarEdicion(roles[0]);
  await m.asentar();
  assert.equal(estado(m).editandoId, 'rol-1');
  assert.equal(estado(m).procesandoId, null);
  assert.deepEqual(m.llamadas[1].args[1], { method: 'PUT', body: { rol: 'NUEVO' } });
  assert.equal(m.toasts.at(-1).mensaje, 'Renombrado rechazado');
  m.desmontar();
});
