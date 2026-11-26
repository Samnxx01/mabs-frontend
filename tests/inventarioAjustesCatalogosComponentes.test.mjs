// Comportamiento de las pantallas de catálogos de ajuste (selectores, modales y formularios): qué piden, cuándo,
// qué muestran y qué avisan. Se escribió contra los componentes ANTES de mover su lógica a hooks, para exigir el
// mismo resultado después. Red y React simulados (tests/helpers/montarComponente.mjs); datos ficticios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarComponente, montar } from './helpers/montarComponente.mjs';

const DIR = 'src/app/presentation/pages/admin/components';
const TipoSelect = await cargarComponente(`${DIR}/InventarioTipoAjusteSelect.tsx`);
const CausalSelect = await cargarComponente(`${DIR}/InventarioCausalAjusteSelect.tsx`);
const TipoModal = await cargarComponente(`${DIR}/InventarioTipoAjusteModal.tsx`);
const CausalModal = await cargarComponente(`${DIR}/InventarioCausalAjusteModal.tsx`);
const TipoForm = await cargarComponente(`${DIR}/inventario-ajuste/InventarioTipoAjusteFormSubmodal.tsx`);
const CausalForm = await cargarComponente(`${DIR}/inventario-ajuste/InventarioCausalAjusteFormSubmodal.tsx`);
const Dinamico = await cargarComponente(`${DIR}/inventario-ajuste/InventarioCatalogoDinamicoSelect.tsx`);

const metodos = (m) => m.llamadas.map((l) => l.metodo);
const falla = (msg) => async () => { throw Object.assign(new Error(msg), { status: 500 }); };
const silenciar = (t) => t.mock.method(console, 'error', () => {});

const TIPOS = [
  { codigo: 'MERMA', nombre: 'Merma', direccion: 'NEGATIVO', estado: false },
  { codigo: 'SOBRANTE', nombre: 'Sobrante', direccion: 'POSITIVO', estado: true },
];

for (const [nombre, Componente, metodo, extra] of [
  ['selector de tipo de ajuste', TipoSelect, 'listarTiposAjusteAdmin', ['Salida · Inactivo', 'Entrada · Activo']],
  ['selector de causal', CausalSelect, 'listarCausalesAjuste', [undefined, undefined]],
]) {
  test(`${nombre}: carga por loadOptions, devuelve el registro elegido y refresca tras registrar`, async () => {
    const elegidos = [];
    const m = montar(Componente, { value: '', refreshKey: 5, onChange: (...a) => elegidos.push(a) }, { [metodo]: async () => TIPOS });
    const select = () => m.uno('InventarioCatalogoDinamicoSelect');
    assert.equal(m.llamadas.length, 0);
    const opciones = await select().loadOptions();
    await m.asentar();
    assert.deepEqual(metodos(m), [metodo]);
    assert.deepEqual(opciones.map((o) => [o.codigo, o.nombre, o.extra]), TIPOS.map((t, i) => [t.codigo, t.nombre, extra[i]]));
    select().onChange('SOBRANTE');
    assert.deepEqual(elegidos, [['SOBRANTE', TIPOS[1]]]);
    assert.equal(select().refreshKey, 5);
    const Submodal = Componente === TipoSelect ? 'InventarioTipoAjusteFormSubmodal' : 'InventarioCausalAjusteFormSubmodal';
    assert.equal(m.uno(Submodal).open, false);
    select().onRegistrarManual();
    await m.asentar();
    assert.equal(m.uno(Submodal).open, true);
    const props = m.uno(Submodal);
    (props.onGuardado || props.onGuardada)();
    await m.asentar();
    assert.equal(select().refreshKey, 6);
  });
}

test('modal de tipos: no pide nada cerrado; al abrir lista y elimina tras confirmar', async (t) => {
  const avisos = [];
  globalThis.window = { confirm: () => true };
  const m = montar(TipoModal, { open: false, onOpenChange() {}, onTiposActualizados: () => avisos.push('x') }, {
    listarTiposAjusteAdmin: async () => TIPOS,
    eliminarTipoAjuste: async () => ({ msg: 'Borrado' }),
  });
  await m.asentar();
  assert.equal(m.llamadas.length, 0);
  await m.actualizar({ open: true });
  assert.deepEqual(metodos(m), ['listarTiposAjusteAdmin']);
  assert.match(m.texto(), /SOBRANTE/);
  m.boton('Eliminar').onClick();
  await m.asentar();
  assert.deepEqual(metodos(m), ['listarTiposAjusteAdmin', 'eliminarTipoAjuste', 'listarTiposAjusteAdmin']);
  assert.deepEqual(m.llamadas[1].args, ['MERMA']);
  assert.deepEqual(m.toasts, [{ tipo: 'success', mensaje: 'Borrado' }]);
  assert.equal(avisos.length, 1);

  globalThis.window = { confirm: () => false };
  m.boton('Eliminar').onClick();
  await m.asentar();
  assert.equal(m.llamadas.length, 3);

  silenciar(t);
  globalThis.window = { confirm: () => true };
  m.servicio.eliminarTipoAjuste = falla('en uso');
  m.boton('Eliminar').onClick();
  await m.asentar();
  assert.equal(m.toasts.at(-1).tipo, 'error');
  assert.equal(avisos.length, 1);
});

test('modal de tipos: crear abre sin registro y editar abre con el registro', async () => {
  const m = montar(TipoModal, { open: true, onOpenChange() {} }, { listarTiposAjusteAdmin: async () => TIPOS });
  await m.asentar();
  m.boton('Editar').onClick();
  await m.asentar();
  assert.equal(m.uno('InventarioTipoAjusteFormSubmodal').registro, TIPOS[0]);
  m.uno('InventarioTipoAjusteFormSubmodal').onOpenChange(false);
  await m.asentar();
  assert.equal(m.uno('InventarioTipoAjusteFormSubmodal').registro, null);
  m.boton('Agregar tipo de ajuste').onClick();
  await m.asentar();
  assert.equal(m.uno('InventarioTipoAjusteFormSubmodal').open, true);
});

test('modal de tipos: error de carga avisa y muestra vacío', async (t) => {
  silenciar(t);
  const m = montar(TipoModal, { open: true, onOpenChange() {} }, { listarTiposAjusteAdmin: falla('boom') });
  await m.asentar();
  assert.equal(m.toasts[0].tipo, 'error');
  assert.match(m.texto(), /No hay tipos de ajuste parametrizados/);
});

const CAUSALES = [
  { codigo: 'A', nombre: 'Con relación', estado: true, tipoMovimientoReferenciaId: 'm1' },
  { codigo: 'B', nombre: 'Huérfana', estado: true, tipoMovimientoId: 'm9', tipoMovimientoReferenciaId: 'm9' },
];
const MOVIMIENTOS = [{ iud: 'm1', codigo: 'SAL', nombre: 'Salida', naturaleza: 'SALIDA', estado: true }];

test('modal de causales: pide causales y tipos en paralelo, completa la relación y elimina', async () => {
  const avisos = [];
  const m = montar(CausalModal, { open: true, onOpenChange() {}, onCausalesActualizadas: () => avisos.push(1) }, {
    listarCausalesAjusteAdmin: async () => CAUSALES,
    listarTiposMovimientoAdmin: async () => MOVIMIENTOS,
    eliminarCausalAjuste: async () => ({}),
  });
  assert.deepEqual(metodos(m), ['listarCausalesAjusteAdmin', 'listarTiposMovimientoAdmin']);
  await m.asentar();
  assert.match(m.texto(), /SAL · Salida/);
  assert.match(m.texto(), /Referencia inválida · m9/);
  m.boton('Eliminar').onClick();
  await m.asentar();
  assert.equal(m.uno('AlertDialog').open, true);
  m.boton('Eliminar definitivamente').onClick({ preventDefault() {} });
  await m.asentar();
  assert.deepEqual(m.llamadas[2], { metodo: 'eliminarCausalAjuste', args: ['A'] });
  assert.deepEqual(metodos(m).slice(3), ['listarCausalesAjusteAdmin', 'listarTiposMovimientoAdmin']);
  assert.deepEqual(m.toasts, [{ tipo: 'success', mensaje: 'Causal "A" eliminada.' }]);
  assert.equal(m.uno('AlertDialog').open, false);
  assert.equal(avisos.length, 1);
});

test('modal de causales: editar pasa una copia y cambia la clave del editor', async () => {
  const m = montar(CausalModal, { open: true, onOpenChange() {} }, {
    listarCausalesAjusteAdmin: async () => CAUSALES, listarTiposMovimientoAdmin: async () => MOVIMIENTOS,
  });
  await m.asentar();
  const clave = () => m.buscar((n) => n.type === 'InventarioCausalAjusteFormSubmodal')[0].key;
  assert.equal(clave(), '0-nuevo');
  m.boton('Editar').onClick();
  await m.asentar();
  assert.equal(clave(), '1-A');
  assert.equal(m.uno('InventarioCausalAjusteFormSubmodal').registro.codigo, 'A');
});

const guardarDe = (m, etiqueta) => m.boton(etiqueta).onClick();

test('formulario de tipo: valida campos y crea con el cuerpo recortado', async () => {
  const eventos = [];
  const m = montar(TipoForm, { open: true, onOpenChange: (v) => eventos.push(['open', v]), onGuardado: () => eventos.push(['ok']) }, {
    crearTipoAjuste: async () => ({ msg: 'Creado' }),
  });
  await m.asentar();
  guardarDe(m, 'Guardar tipo');
  await m.asentar();
  assert.equal(m.llamadas.length, 0);
  assert.deepEqual(m.toasts, [{ tipo: 'error', mensaje: 'Código y nombre son obligatorios.' }]);
  m.uno('InventarioCodigoPresetField').onChange('NUEVO');
  m.uno('Input', (p) => p.placeholder === 'Merma por vencimiento').onChange({ target: { value: '  Nombre  ' } });
  await m.asentar();
  guardarDe(m, 'Guardar tipo');
  await m.asentar();
  assert.deepEqual(m.llamadas, [{ metodo: 'crearTipoAjuste', args: [{ codigo: 'NUEVO', nombre: 'Nombre', direccion: 'POSITIVO', descripcion: '', estado: true }] }]);
  assert.equal(m.toasts.at(-1).mensaje, 'Creado');
  assert.deepEqual(eventos, [['ok'], ['open', false]]);
});

test('formulario de tipo: editar actualiza por código; el error avisa y no cierra', async (t) => {
  silenciar(t);
  const eventos = [];
  const m = montar(TipoForm, { open: true, registro: { codigo: 'MERMA', nombre: 'Merma', direccion: 'NEGATIVO' }, onOpenChange: () => eventos.push('open') }, {
    actualizarTipoAjuste: falla('rechazado'),
  });
  await m.asentar();
  guardarDe(m, 'Guardar cambios');
  await m.asentar();
  assert.deepEqual(m.llamadas, [{ metodo: 'actualizarTipoAjuste', args: ['MERMA', { nombre: 'Merma', direccion: 'NEGATIVO', descripcion: '', estado: true }] }]);
  assert.equal(m.toasts[0].tipo, 'error');
  assert.equal(eventos.length, 0);
});

test('formulario de causal: pide tipos de movimiento solo abierto y filtra los inactivos', async () => {
  const m = montar(CausalForm, { open: false, onOpenChange() {} }, {
    listarTiposMovimientoAdmin: async () => [...MOVIMIENTOS, { iud: 'm2', codigo: 'X', nombre: 'Inactivo', estado: false }],
  });
  await m.asentar();
  assert.equal(m.llamadas.length, 0);
  await m.actualizar({ open: true });
  assert.deepEqual(metodos(m), ['listarTiposMovimientoAdmin']);
  assert.match(m.texto(), /SAL · Salida/);
  assert.doesNotMatch(m.texto(), /Inactivo \(/);
});

test('formulario de causal: valida, crea y edita', async () => {
  const eventos = [];
  const servicio = {
    listarTiposMovimientoAdmin: async () => MOVIMIENTOS,
    crearCausalAjuste: async () => ({}),
    actualizarCausalAjuste: async () => ({}),
  };
  const m = montar(CausalForm, { open: true, onOpenChange: () => eventos.push('cerrar'), onGuardada: () => eventos.push('ok') }, servicio);
  await m.asentar();
  guardarDe(m, 'Guardar causal');
  await m.asentar();
  assert.equal(m.toasts[0].mensaje, 'Código, nombre y tipo de movimiento son obligatorios.');
  m.uno('Input', (p) => p.id === 'causal-ajuste-codigo').onChange({ target: { value: 'ajuste calidad' } });
  m.uno('Input', (p) => p.placeholder === 'Merma por vencimiento').onChange({ target: { value: 'N' } });
  m.uno('Select').onValueChange('m1');
  await m.asentar();
  guardarDe(m, 'Guardar causal');
  await m.asentar();
  assert.deepEqual(m.llamadas.at(-1), { metodo: 'crearCausalAjuste', args: [{ codigo: 'AJUSTE_CALIDAD', nombre: 'N', descripcion: '', tipoMovimientoId: 'm1', estado: true }] });
  assert.equal(m.toasts.at(-1).mensaje, 'Causal "AJUSTE_CALIDAD" registrada correctamente.');
  assert.deepEqual(eventos, ['ok', 'cerrar']);

  const e = montar(CausalForm, { open: true, onOpenChange() {}, registro: { codigo: 'A', nombre: 'Nom', tipoMovimiento: { iud: 'm1' } } }, servicio);
  await e.asentar();
  guardarDe(e, 'Guardar cambios');
  await e.asentar();
  assert.deepEqual(e.llamadas.at(-1), { metodo: 'actualizarCausalAjuste', args: ['A', { nombre: 'Nom', descripcion: '', tipoMovimientoId: 'm1', estado: true }] });
});

test('catálogo dinámico: carga, autoselecciona el primero, recarga con refreshKey y vacía ante error', async (t) => {
  silenciar(t);
  let veces = 0;
  const elegidos = [];
  const loadOptions = async () => { veces += 1; if (veces === 3) throw new Error('x'); return [{ codigo: 'U', nombre: 'Uno' }]; };
  const m = montar(Dinamico, { label: 'L', value: '', options: [], onChange: (...a) => elegidos.push(a), loadOptions, refreshKey: 0 });
  await m.asentar();
  assert.equal(veces, 1);
  assert.equal(elegidos[0][0], 'U');
  assert.match(m.texto(), /Uno/);
  await m.actualizar({ value: 'U' });
  assert.equal(veces, 1);
  await m.actualizar({ refreshKey: 1 });
  assert.equal(veces, 2);
  assert.equal(elegidos.length, 1);
  await m.actualizar({ refreshKey: 2 });
  assert.doesNotMatch(m.texto(), /Uno/);
});

test('catálogo dinámico sin loadOptions: usa las opciones recibidas', async () => {
  const m = montar(Dinamico, { label: 'L', value: '', options: [{ codigo: 'A', nombre: 'Alfa' }], onChange() {} });
  await m.asentar();
  assert.match(m.texto(), /Alfa/);
  await m.actualizar({ options: [{ codigo: 'B', nombre: 'Beta' }] });
  assert.match(m.texto(), /Beta/);
});
