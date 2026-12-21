import test from 'node:test';
import assert from 'node:assert/strict';
import { cobroResuelto, explicarCobro } from '../src/app/application/membresia/cobroComisiones.ts';

const cobro = (estado, id = 'a') => ({ id, estado, monto: 600 });
const resumen = (extra = {}) => ({ habilitado: true, montoMinimo: 1000, disponible: 600, faltante: 400, motivo: null, cobros: [], ...extra });
const dinero = valor => `$${valor}`;

test('explica por que el boton esta activo o no', () => {
  assert.equal(explicarCobro(resumen(), dinero), 'Disponible: $600');
  assert.equal(explicarCobro(resumen({ motivo: 'MONTO_INSUFICIENTE' }), dinero), 'Tienes $600. Te faltan $400 para el mínimo de $1000');
  assert.equal(explicarCobro(resumen({ motivo: 'EN_REVISION', cobros: [cobro('SOLICITADO')] }), dinero), 'Cobro de $600 en revisión');
  assert.match(explicarCobro(resumen({ motivo: 'SIN_PERFIL' }), dinero), /Información Personal.*cuenta bancaria/);
  assert.match(explicarCobro(resumen({ motivo: 'SIN_CUENTA' }), dinero), /cuenta bancaria/);
});

test('avisa una sola vez cuando el cobro en revision se resuelve', () => {
  const abierto = resumen({ cobros: [cobro('SOLICITADO')] });
  const pagado = resumen({ cobros: [cobro('PAGADO')] });
  assert.equal(cobroResuelto(abierto, pagado).estado, 'PAGADO');
  assert.equal(cobroResuelto(pagado, pagado), null);
  assert.equal(cobroResuelto(null, pagado), null);
  assert.equal(cobroResuelto(abierto, abierto), null);
});
