// Comportamiento del diálogo de responsabilidades fiscales DIAN de un proveedor (GET/PUT /api/inventario/compras/proveedores/{id}/responsabilidades).
// Escrito contra el componente ANTES de mover su lógica al hook useProveedorResponsabilidades y repetido después: debe seguir en verde.
// React, services y toasts simulados; datos ficticios. No es una prueba en navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarComponente, montar } from './helpers/montarComponente.mjs';

const Modal = await cargarComponente('src/app/presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx');

const CATALOGO = ['O-13', 'O-15', 'O-23', 'O-47', 'R-99-PN'].map((codigo) => ({ codigo, nombre: `Nombre ${codigo}`, descripcion: `Desc ${codigo}` }));
const proveedor = { _id: 'p1', nombre: 'Proveedor Ficticio', nit: '900000001' };

const preparar = ({ catalogo = CATALOGO, asignadas = [{ responsabilidadCodigo: 'O-13', nombre: 'x' }], abierto = true, extra = {} } = {}) => {
  const cierres = [];
  const servicio = {
    listarCatalogoCodigos: async () => catalogo,
    listarResponsabilidadesProveedor: async () => asignadas,
    guardarResponsabilidadesProveedor: async () => ({ msg: 'Guardado ficticio' }),
    sembrarCatalogoCodigosOficiales: async () => ({ msg: 'Sembrado ficticio' }),
    ...extra,
  };
  const m = montar(Modal, { open: abierto, onOpenChange: (v) => cierres.push(v), proveedor }, servicio);
  return { m, cierres };
};
const checks = (m) => m.buscar((n) => n.type === 'Checkbox' && String(n.props.id || '').startsWith('resp-'));

test('al abrir pide en paralelo el catálogo DIAN y las responsabilidades del proveedor y marca las asignadas', async () => {
  const { m } = preparar();
  await m.asentar();
  assert.deepEqual(m.llamadas.map((l) => l.metodo).sort(), ['listarCatalogoCodigos', 'listarResponsabilidadesProveedor']);
  assert.deepEqual(m.llamadas.find((l) => l.metodo === 'listarCatalogoCodigos').args, ['DIAN_RESPONSABILIDADES']);
  assert.deepEqual(m.llamadas.find((l) => l.metodo === 'listarResponsabilidadesProveedor').args, ['p1']);
  const c = checks(m);
  assert.equal(c.length, 5);
  assert.deepEqual(c.map((n) => n.props.checked), [true, false, false, false, false]);
});

test('cerrado no consulta nada', async () => {
  const { m } = preparar({ abierto: false });
  await m.asentar();
  assert.equal(m.llamadas.length, 0);
});

test('R-99-PN es excluyente: al marcarlo deja solo ese y al marcar otro lo quita', async () => {
  const { m } = preparar();
  await m.asentar();
  checks(m).find((n) => n.props.id === 'resp-R-99-PN').props.onCheckedChange();
  await m.asentar();
  assert.deepEqual(checks(m).map((n) => n.props.checked), [false, false, false, false, true]);
  checks(m).find((n) => n.props.id === 'resp-O-15').props.onCheckedChange();
  await m.asentar();
  assert.deepEqual(checks(m).map((n) => n.props.checked), [false, true, false, false, false]);
});

test('guardar exige confirmar el RUT y al guardar envía la selección, avisa y cierra el diálogo', async () => {
  const { m, cierres } = preparar();
  await m.asentar();
  const guardar = () => m.boton('Guardar responsabilidades');
  assert.equal(guardar().disabled, true, 'sin confirmar el RUT el botón está deshabilitado');
  m.uno('Checkbox', (p) => !p.id).onCheckedChange(true);
  await m.asentar();
  assert.equal(guardar().disabled, false);
  await guardar().onClick();
  await m.asentar();
  assert.deepEqual(m.llamadas.find((l) => l.metodo === 'guardarResponsabilidadesProveedor').args, ['p1', ['O-13']]);
  assert.deepEqual(m.toasts.at(-1), { tipo: 'success', mensaje: 'Guardado ficticio' });
  assert.deepEqual(cierres, [false]);
});

test('guardar sin selección avisa con warning y no llama al servicio', async () => {
  const { m } = preparar({ asignadas: [] });
  await m.asentar();
  m.uno('Checkbox', (p) => !p.id).onCheckedChange(true);
  await m.asentar();
  await m.boton('Guardar responsabilidades').onClick();
  await m.asentar();
  assert.equal(m.llamadas.some((l) => l.metodo === 'guardarResponsabilidadesProveedor'), false);
  assert.equal(m.toasts.at(-1).tipo, 'warning');
});

test('error al guardar muestra el mensaje sin el prefijo [status] y no cierra', async () => {
  const { m, cierres } = preparar({ extra: { guardarResponsabilidadesProveedor: async () => { throw new Error('[409] Conflicto ficticio'); } } });
  await m.asentar();
  m.uno('Checkbox', (p) => !p.id).onCheckedChange(true);
  await m.asentar();
  await m.boton('Guardar responsabilidades').onClick();
  await m.asentar();
  assert.deepEqual(m.toasts.at(-1), { tipo: 'error', mensaje: 'Conflicto ficticio' });
  assert.deepEqual(cierres, []);
});

test('error al cargar vacía catálogo y selección y avisa', async () => {
  const { m } = preparar({ extra: { listarResponsabilidadesProveedor: async () => { throw new Error('[500] Falla ficticia'); } } });
  await m.asentar();
  assert.equal(m.toasts[0].tipo, 'error');
  assert.equal(checks(m).length, 0);
  assert.match(m.texto(), /catálogo técnico no está cargado/i);
});

test('catálogo vacío ofrece cargar el oficial y luego recarga', async () => {
  let vacio = true;
  const { m } = preparar({ extra: { listarCatalogoCodigos: async () => (vacio ? [] : CATALOGO), sembrarCatalogoCodigosOficiales: async () => { vacio = false; return { msg: 'Sembrado ficticio' }; } } });
  await m.asentar();
  await m.boton('Cargar catálogo oficial DIAN').onClick();
  await m.asentar();
  assert.deepEqual(m.toasts.at(-1), { tipo: 'success', mensaje: 'Sembrado ficticio' });
  assert.equal(m.llamadas.filter((l) => l.metodo === 'listarCatalogoCodigos').length, 2);
  assert.equal(checks(m).length, 5);
});
