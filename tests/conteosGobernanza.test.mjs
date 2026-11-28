// Fija los conteos de gobernanza y políticas que se sacaron de los componentes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const g = await cargarServicio('src/app/services/gobernanza/conteosGobernanza.ts');
const plano = (x) => JSON.parse(JSON.stringify(x));

test('alcances, pendientes y usuarios en línea', () => {
  assert.equal(g.totalUsuariosAlcances([{ usuariosIds: [1, 2] }, {}]), 2);
  assert.equal(g.rutasPendientesSincronizar([{ rutasNoAgregadasTotal: '3' }, null, {}]), 3);
  const usuarios = [{ id: ' A ', correo: 'x@x.co' }, { id: 'b', correo: ' Y@Y.CO ' }, { id: 'c' }];
  assert.equal(g.contarUsuariosEnLinea(usuarios, new Set(['a', 'y@y.co']), (u) => u.id), 2);
});

test('formularios por módulo y preferencia del catálogo', () => {
  const modulos = [['a', 'b'], ['c']];
  const forms = (m) => m;
  assert.equal(g.contarFormularios(modulos, forms), 3);
  assert.equal(g.contarFormulariosMarcados(modulos, forms, (f) => f, new Set(['a', 'c'])), 2);
  assert.deepEqual(plano(g.preferirConteoCatalogo({ total: 4, parametrizadas: 1 }, 2, 3)), { parametrizadas: 1, total: 4 });
  assert.deepEqual(plano(g.preferirConteoCatalogo({ total: 0, parametrizadas: 9 }, 2, 3)), { parametrizadas: 2, total: 3 });
});

test('permisos a insertar, reglas DIOS y agrupación por pipeline', () => {
  const rows = [{ vistaId: 'v', accionId: ['a', 'b'] }, { vistaId: '', accionId: ['c'] }];
  assert.deepEqual(plano(g.conteoPermisosInsertar(false, 10, 3, rows)), { vistas: 1, acciones: 3 });
  assert.deepEqual(plano(g.conteoPermisosInsertar(true, 10, 3, rows)), { vistas: 10, acciones: 30 });
  const reglas = [{ estado: true, recurso: [1], accionesUsu: [1, 2] }, { estado: false, recurso: [1, 2] }];
  const r = g.resumenReglasDios(reglas, true);
  assert.deepEqual([r.reglasFiltradas.length, r.totalVistas, r.totalAcciones, r.hayDesactivadas], [1, 1, 2, true]);
  assert.equal(g.separarTenantsDios([{ puedeManipularDios: true }, {}]).tenantsBloqueados.length, 1);
  assert.deepEqual(plano(g.agruparPorPipeline([{ pipeline: 'B' }, {}, { pipeline: 'B' }])).map(([k, v]) => [k, v.length]), [['B', 2], ['SIN_PIPELINE', 1]]);
});
