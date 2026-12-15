// Etiquetas de la factura electrónica en la lista de pedidos: estado en español y medio de pago corto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

test('el estado de transmisión se muestra en español', async () => {
  const s = await cargarServicio('src/app/services/carrito/facturaElectronicaEtiquetas.ts');
  assert.equal(s.etiquetaEstadoDian('NOT_REQUESTED'), 'Sin transmitir');
  assert.equal(s.etiquetaEstadoDian('accepted'), 'Aceptada por la DIAN');
  assert.equal(s.etiquetaEstadoDian(''), 'Sin transmitir');
  assert.equal(s.etiquetaEstadoDian('OTRO'), 'OTRO');
});

test('el medio de pago largo se reduce a su nombre corto', async () => {
  const s = await cargarServicio('src/app/services/carrito/facturaElectronicaEtiquetas.ts');
  const largo = 'NEQUI S.A. COMPAÑÍA DE FINANCIAMIENTO (EN ADELANTE LA SOCIEDAD), PODRÁ GIRAR TAMBIÉN CON LA DENOMINACIÓN SOCIAL NEQUI S.A., PUDIENDO IDENTIFICAR SUS ESTABLECIMIENTOS DE COMERCIO , PRODUCTOS Y SERVICIOS CON EL NOMBRE COMERCIAL DE NEQUI';
  assert.equal(s.etiquetaMedioPago(largo), 'Nequi');
  assert.equal(s.etiquetaMedioPago('CARD'), 'Card');
  assert.equal(s.etiquetaMedioPago('NO_IDENTIFICADO'), 'No Identificado');
  assert.equal(s.etiquetaMedioPago(''), 'No identificado');
  assert.equal(s.etiquetaMedioPago('BANCOLOMBIA S.A.S. BIC, algo más'), 'Bancolombia');
  assert.equal(s.etiquetaMedioPago('Efectivo'), 'Efectivo');
});
