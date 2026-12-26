// Ajuste de estado durante el render con React real: los dos `useAjustarAlCambiar`, el formulario de edición
// de usuario y el selector de representante. `commits` solo contiene lo que llegó a pintarse. Sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { avisosSimulados, cargar, espia, montar } from './helpers/montarConReact.mjs';

// ── useAjustarAlCambiar (las dos copias deben comportarse igual) ─────────────
for (const ruta of ['src/app/hooks/useAjustarAlCambiar.ts', 'src/app/presentation/pages/admin/hooks/useAjustarAlCambiar.ts']) {
  const { useAjustarAlCambiar } = cargar(ruta);
  /** Hook de sonda: `vista` se copia de `valor` solo a través del ajuste. */
  const sonda = (ajustes, opciones) => ({ valor }) => {
    const [vista, setVista] = React.useState('inicial');
    useAjustarAlCambiar([valor], () => { ajustes.push(valor); setVista(valor); }, opciones);
    return vista;
  };

  test(`${ruta}: sin incluirMontaje no ajusta al montar y solo ajusta cuando cambia la dependencia`, async () => {
    const ajustes = [];
    const h = await montar(sonda(ajustes), { valor: 'a' });
    assert.equal(h.actual, 'inicial');
    assert.deepEqual(ajustes, []);
    await h.actualizar({ valor: 'a' });
    assert.deepEqual(ajustes, []);
    await h.actualizar({ valor: 'b' });
    assert.deepEqual(ajustes, ['b']);
    assert.equal(h.actual, 'b');
    await h.actualizar({ valor: 'b' });
    assert.deepEqual(ajustes, ['b']);
  });

  test(`${ruta}: con incluirMontaje ajusta una vez al montar y el primer cuadro pintado ya está ajustado`, async () => {
    const ajustes = [];
    const h = await montar(sonda(ajustes, { incluirMontaje: true }), { valor: 'a' });
    assert.deepEqual(h.commits, ['a']);
    assert.deepEqual(ajustes, ['a']);
    await h.actualizar({ valor: 'b' });
    assert.deepEqual(h.commits, ['a', 'b'], 'no se pinta un cuadro intermedio con el estado viejo');
    assert.deepEqual(ajustes, ['a', 'b']);
  });

  test(`${ruta}: compara con Object.is y detecta cambios de longitud`, async () => {
    let ajustes = 0;
    const h = await montar(({ deps }) => { useAjustarAlCambiar(deps, () => { ajustes += 1; }); return null; }, { deps: [NaN] });
    await h.actualizar({ deps: [NaN] });
    assert.equal(ajustes, 0, 'NaN no cuenta como cambio');
    await h.actualizar({ deps: [0] });
    await h.actualizar({ deps: [-0] });
    assert.equal(ajustes, 2, '0 y -0 son distintos');
    await h.actualizar({ deps: [-0, 1] });
    assert.equal(ajustes, 3);
  });

  test(`${ruta}: una dependencia recreada en cada render se denuncia como bucle (no se queda colgado)`, async () => {
    await assert.rejects(
      montar(() => { useAjustarAlCambiar([[]], () => {}, { incluirMontaje: true }); return null; }, {}),
      /Too many re-renders/,
    );
  });
}

// ── useUserEditForm ──────────────────────────────────────────────────────────
function formularioUsuario(props, { soloLectura = false } = {}) {
  const avisos = avisosSimulados();
  const bloqueo = espia(() => ({ soloLectura }));
  const { useUserEditForm } = cargar('src/app/presentation/components/admin/hooks/useUserEditForm.ts', {
    ...avisos.modulos, '@/app/hooks/useBloqueoFormulario': { useBloqueoFormulario: bloqueo },
    '@/app/providers/AuthProvider': { useAuth: () => ({ user: { _id: 'u-sesion', correo: 'yo@x.co' } }) },
  });
  const onSave = espia(async () => {});
  const onClose = espia();
  return { avisos, bloqueo, onSave, onClose, montar: () => montar(useUserEditForm, { onSave, onClose, ...props }) };
}
const ana = { _id: 'u-ana', correo: 'ana@x.co', rol: 'ADMIN' };
const luis = { _id: 'u-luis', correo: 'luis@x.co' };
const evento = () => ({ preventDefault() {} });

test('useUserEditForm: montado ya abierto con usuario muestra su correo y rol desde el primer cuadro', async () => {
  const caso = formularioUsuario({ open: true, user: ana });
  const h = await caso.montar();
  assert.deepEqual(h.commits[0].formData, { correo: 'ana@x.co', rol: 'ADMIN' });
  assert.deepEqual(h.actual.formData, { correo: 'ana@x.co', rol: 'ADMIN' });
  assert.deepEqual(caso.bloqueo.llamadas.at(-1), ['USUARIO_TENANT', 'u-ana', true]);
});

test('useUserEditForm: cambiar de usuario recarga el formulario (sin rol queda vacío) y un repintado no pisa lo escrito', async () => {
  const h = await formularioUsuario({ open: true, user: ana }).montar();
  await h.actuar(() => h.actual.handleChange({ target: { name: 'correo', value: 'nuevo@x.co' } }));
  await h.actuar(() => h.actual.handleSelectChange('VENDEDOR'));
  await h.actualizar({ onClose: () => {} });
  assert.deepEqual(h.actual.formData, { correo: 'nuevo@x.co', rol: 'VENDEDOR' });
  await h.actualizar({ user: luis });
  assert.deepEqual(h.actual.formData, { correo: 'luis@x.co', rol: '' });
});

test('useUserEditForm: cerrar limpia y reabrir vuelve a los datos del usuario, no al borrador descartado', async () => {
  const h = await formularioUsuario({ open: true, user: ana }).montar();
  await h.actuar(() => h.actual.handleChange({ target: { name: 'correo', value: 'borrador@x.co' } }));
  await h.actualizar({ open: false });
  assert.deepEqual(h.actual.formData, { correo: '', rol: '' });
  await h.actualizar({ open: true });
  assert.deepEqual(h.actual.formData, { correo: 'ana@x.co', rol: 'ADMIN' });
});

test('useUserEditForm: montado cerrado y abierto después carga el usuario', async () => {
  const h = await formularioUsuario({ open: false, user: null }).montar();
  assert.equal(h.actual.formData.correo, '');
  await h.actualizar({ open: true, user: ana });
  assert.deepEqual(h.actual.formData, { correo: 'ana@x.co', rol: 'ADMIN' });
});

test('useUserEditForm: guardar envía solo lo cambiado y cierra; bloqueado por otro usuario no guarda', async () => {
  const libre = formularioUsuario({ open: true, user: ana });
  const h = await libre.montar();
  await h.actuar(() => h.actual.handleChange({ target: { name: 'correo', value: 'otra@x.co' } }));
  await h.actuar(() => h.actual.handleSubmit(evento()));
  assert.deepEqual(libre.onSave.llamadas, [[{ correo: 'otra@x.co' }]]);
  assert.equal(libre.onClose.llamadas.length, 1);

  const bloqueado = formularioUsuario({ open: true, user: ana }, { soloLectura: true });
  const otro = await bloqueado.montar();
  await otro.actuar(() => otro.actual.handleSubmit(evento()));
  assert.equal(bloqueado.onSave.llamadas.length, 0);
  assert.equal(bloqueado.onClose.llamadas.length, 0);
});

// ── useDesactivarRepresentante ───────────────────────────────────────────────
function representante(user, respuesta = { ok: true }) {
  const avisos = avisosSimulados();
  const borrar = espia(async () => respuesta);
  const { useDesactivarRepresentante } = cargar('src/app/presentation/pages/admin/hooks/useDesactivarRepresentante.ts', {
    ...avisos.modulos,
    '@/app/providers/AuthProvider': { useAuth: () => ({ user }) },
    '@/app/services/admin/desactivarRepresentanteService': { deleteConfigParametrizacionDesactivarRepreCoporativa: borrar },
  });
  return { avisos, borrar, montar: (props) => montar(useDesactivarRepresentante, props) };
}
const superAdmin = { tenantSuperAdminId: 'sa' };
const tenantGlobal = { tenantSuperAdminId: 'sa', tenantGlobalId: 'tg' };
const lista = [{ _id: 'r1', nombre_representante_legal: 'Uno' }, { iud: 'r2', nombre_representante_legal: 'Dos' }];

test('useDesactivarRepresentante: sin la prop `representantes` monta y se repinta sin bucle', async () => {
  const h = await representante(superAdmin).montar({});
  assert.equal(h.actual.selectedRepresentativeId, '');
  assert.deepEqual(h.actual.representativeOptions, []);
  await h.actuar(() => h.actual.setIsDialogOpen(true));
  await h.actualizar({ onSuccess: () => {} });
  assert.equal(h.actual.isDialogOpen, true);
  assert.ok(h.commits.length <= 4, `repintados de más: ${h.commits.length}`);
});

test('useDesactivarRepresentante: sin lista pero con idRepresentante lo deja elegido al montar y lo sigue al cambiar', async () => {
  const h = await representante(superAdmin).montar({ idRepresentante: 'r9' });
  assert.equal(h.commits[0].selectedRepresentativeId, 'r9');
  await h.actualizar({ idRepresentante: 'r8' });
  assert.equal(h.actual.selectedRepresentativeId, 'r8');
});

test('useDesactivarRepresentante: elige el primero, conserva la selección vigente y la cambia si desaparece', async () => {
  const h = await representante(superAdmin).montar({ representantes: lista });
  assert.equal(h.actual.selectedRepresentativeId, 'r1');
  await h.actuar(() => h.actual.setSelectedRepresentativeId('r2'));
  await h.actualizar({ representantes: [...lista] });
  assert.equal(h.actual.selectedRepresentativeId, 'r2');
  await h.actualizar({ representantes: [lista[0]] });
  assert.equal(h.actual.selectedRepresentativeId, 'r1');
});

test('useDesactivarRepresentante: quien no puede eliminar vuelve a «desactivar» y el servicio recibe esa acción', async () => {
  const caso = representante(tenantGlobal);
  const onSuccess = espia();
  const h = await caso.montar({ representantes: lista, onSuccess });
  await h.actuar(() => h.actual.setSelectedAction('ELIMINAR'));
  assert.equal(h.actual.selectedAction, 'DESACTIVAR');
  await h.actuar(() => h.actual.executeAction());
  assert.deepEqual(caso.borrar.llamadas, [['r1', 'DESACTIVAR']]);
  assert.equal(onSuccess.llamadas.length, 1);
  assert.equal(h.actual.isSubmitting, false);
});

test('useDesactivarRepresentante: SuperAdmin conserva «eliminar»; sin selección no se llama al servicio', async () => {
  const caso = representante(superAdmin);
  const h = await caso.montar({});
  await h.actuar(() => h.actual.setSelectedAction('ELIMINAR'));
  assert.equal(h.actual.selectedAction, 'ELIMINAR');
  await h.actuar(() => h.actual.executeAction());
  assert.equal(caso.borrar.llamadas.length, 0);
  assert.deepEqual(caso.avisos.lista, [['error', 'Selecciona un representante']]);
});
