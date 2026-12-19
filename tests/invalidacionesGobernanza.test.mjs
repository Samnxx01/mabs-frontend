import test from 'node:test';
import assert from 'node:assert/strict';
import { agruparInvalidaciones } from '../src/app/application/gobernanza/agruparInvalidaciones.ts';

test('el agrupador filtra ámbitos, entrega una vez y cancela al desmontar', () => {
  const tareas = new Set();
  const avisos = [];
  const grupo = agruparInvalidaciones(aviso => avisos.push(aviso), tarea => {
    tareas.add(tarea);
    return () => tareas.delete(tarea);
  }, ['perfil', 'sociedades']);
  grupo.agregar({ id: 1, scopes: ['perfil'] });
  grupo.agregar({ id: 2, scopes: ['sociedades', 'perfil'] });
  grupo.agregar({ id: 3, scopes: ['otro'] });
  assert.equal(tareas.size, 1);
  for (const tarea of tareas) tarea();
  tareas.clear();
  assert.deepEqual(avisos, [{ id: 2, scopes: ['perfil', 'sociedades'] }]);
  grupo.agregar({ id: 4, scopes: ['perfil'] });
  grupo.cancelar();
  assert.equal(tareas.size, 0);
  assert.equal(avisos.length, 1);
});
