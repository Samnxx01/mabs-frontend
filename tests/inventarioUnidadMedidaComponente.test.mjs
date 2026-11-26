// Comportamiento del diálogo de unidades de medida (alta de tipo de unidad, filtros de unidad base y conversión).
// Escrito contra el componente ANTES de mover su lógica a un hook. React y red simulados; datos ficticios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarComponente, montar } from './helpers/montarComponente.mjs';

const Modal = await cargarComponente('src/app/presentation/pages/admin/components/InventarioUnidadMedidaModal.tsx');

const unidades = [
  { _id: 'u1', codigo: 'UNIDAD', nombre: 'Unidad base', tipoUnidad: 'UNIDAD', estado: true, esUnidadBaseInventario: true },
  { _id: 'u2', codigo: 'KG', nombre: 'Kilo base', tipoUnidad: 'PESO', estado: true, esUnidadBaseInventario: true },
  { _id: 'u3', codigo: 'VIEJA', nombre: 'Inactiva base', tipoUnidad: 'UNIDAD', estado: false, esUnidadBaseInventario: true },
];
const tiposUnidad = [{ _id: 't1', codigo: 'UNIDAD', nombre: 'Unidad', estado: true }, { _id: 't2', codigo: 'APAGADO', nombre: 'Tipo apagado', estado: false }];
const draft = { codigo: 'caja12', nombre: 'Caja', tipoUnidad: 'UNIDAD', descripcion: '', estado: true, esUnidadBaseInventario: false, unidadBaseRelacionadaId: 'u1', factorConversionHaciaBase: '12,5' };

const preparar = (extra = {}) => {
  const cambios = [];
  const creados = [];
  const m = montar(Modal, {
    open: true, saving: false, unidades, tiposUnidad, draft,
    onOpenChange() {}, onSubmit() {}, onEdit() {}, onReset() {}, onDelete() {}, async onInactivate() {},
    onDraftChange: (d) => cambios.push(d),
    onCreateTipoUnidad: async (p) => { creados.push(p); return { codigo: 'EMPAQUE' }; },
    ...extra,
  });
  return { m, cambios, creados };
};

test('filtra tipos activos y unidades base del mismo tipo, y muestra la conversión', () => {
  const { m } = preparar();
  const valores = m.buscar((n) => n.type === 'SelectItem').map((n) => n.props.value);
  assert.ok(valores.includes('UNIDAD') && !valores.includes('APAGADO'));
  assert.ok(valores.includes('u1') && !valores.includes('u2') && !valores.includes('u3'));
  assert.match(m.texto(), /1 CAJA12 = 12,5 UNIDAD/);
});

test('marcar como unidad base limpia la relación y el factor', () => {
  const { m, cambios } = preparar();
  m.uno('Checkbox').onCheckedChange(true);
  assert.deepEqual([cambios[0].esUnidadBaseInventario, cambios[0].unidadBaseRelacionadaId, cambios[0].factorConversionHaciaBase], [true, '', '']);
  m.uno('Input', (p) => String(p.value) === 'caja12').onChange({ target: { value: 'abc' } });
  assert.equal(cambios[1].codigo, 'ABC');
});

test('crear tipo de unidad: exige nombre, envía recortado y lo selecciona', async () => {
  const { m, cambios, creados } = preparar();
  m.boton('Crear tipo').onClick();
  await m.asentar();
  assert.equal(creados.length, 0);
  assert.deepEqual(m.toasts, [{ tipo: 'error', mensaje: 'El nombre del tipo de unidad es obligatorio.' }]);
  m.uno('Input', (p) => p.placeholder === 'EMPAQUE').onChange({ target: { value: ' emp ' } });
  m.uno('Input', (p) => p.placeholder === 'Empaque').onChange({ target: { value: '  Empaque  ' } });
  await m.asentar();
  m.boton('Crear tipo').onClick();
  await m.asentar();
  assert.deepEqual(creados, [{ codigo: 'EMP', nombre: 'Empaque', descripcion: '' }]);
  assert.equal(cambios.at(-1).tipoUnidad, 'EMPAQUE');
  assert.equal(m.toasts.at(-1).mensaje, 'Tipo de unidad creado.');
  assert.equal(m.uno('Input', (p) => p.placeholder === 'Empaque').value, '');
});

test('crear tipo de unidad: el error muestra el mensaje sin el prefijo del status', async () => {
  const { m, cambios } = preparar({ onCreateTipoUnidad: async () => { throw new Error('[400] El tipo ya existe.'); } });
  m.uno('Input', (p) => p.placeholder === 'Empaque').onChange({ target: { value: 'X' } });
  await m.asentar();
  m.boton('Crear tipo').onClick();
  await m.asentar();
  assert.deepEqual(m.toasts, [{ tipo: 'error', mensaje: 'El tipo ya existe.' }]);
  assert.equal(cambios.length, 0);
});
