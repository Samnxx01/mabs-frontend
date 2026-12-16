import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const provider = readFileSync('src/app/hooks/carrito/useEstadoCarrito.ts', 'utf8');
const ast = ts.createSourceFile('useEstadoCarrito.ts', provider, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
function find(root, predicate) {
  if (predicate(root)) return root;
  let found;
  ts.forEachChild(root, (child) => { found ||= find(child, predicate); });
  return found;
}

test('el último ítem cancelado limpia el pago y los totales y avisa una sola vez', () => {
  const node = find(ast, (node) => ts.isVariableDeclaration(node) && node.name.getText(ast) === 'applyBackendCart');
  assert.ok(node);
  const states = {}, avisos = [];
  let limpiezas = 0;
  const context = {
    useCallback: fn => fn, cantidadItemsAnterior: { current: 0 }, revisionCarrito: { current: 0 }, estadoActual: { current: {} },
    clearCheckoutSessionCompleta: () => { limpiezas++; },
    toast: { info: (message) => avisos.push(message) },
    getCarritoPublicId: cart => cart._id || '', mapBackendCart: cart => cart.items,
  };
  for (const name of ['BackendCartId', 'CartItems', 'TotalDescuentoCodigo', 'TotalImpuestos', 'DetalleImpuestos', 'TotalBackend', 'DescuentoAplicado', 'CarritoCancelado']) {
    context[`set${name}`] = value => { states[name] = value; };
  }
  const compiled = ts.transpileModule(`const apply = ${node.initializer.getText(ast)}; globalThis.apply = apply;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.createContext(context);
  vm.runInContext(compiled, context);
  context.apply({ estado: 'CANCELADO', items: [], total: 0 });
  assert.equal(limpiezas, 0, 'hidratar sin carrito no borra una confirmación de pago anterior');
  assert.equal(avisos.length, 0);
  context.apply({ _id: 'carrito', estado: 'ACTIVO', items: [{ cantidad: 1 }], total: 15000 });
  context.apply({ estado: 'CANCELADO', items: [], total: 0 });
  assert.equal(states.TotalBackend, 0);
  assert.equal(states.BackendCartId, null);
  assert.equal(states.CarritoCancelado, true);
  assert.equal(states.CartItems.length, 0);
  assert.equal(limpiezas, 1);
  assert.deepEqual(avisos, ['Transacción cancelada']);
  context.apply({ estado: 'CANCELADO', items: [], total: 0 });
  assert.equal(avisos.length, 1);
  context.apply({ _id: 'nuevo', estado: 'ACTIVO', items: [{ cantidad: 1 }] });
  assert.equal(states.CarritoCancelado, false);
});

test('checkout vacío muestra cancelación sin ocultar carga, pago en recuperación o confirmación', () => {
  const source = readFileSync('src/app/presentation/pages/checkout/Checkout.tsx', 'utf8');
  const tree = ts.createSourceFile('Checkout.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const condition = find(tree, node => ts.isIfStatement(node)
    && node.thenStatement.getText(tree).includes('return <CheckoutCarritoVacio'));
  assert.ok(condition);
  const show = overrides => vm.runInNewContext(condition.expression.getText(tree), {
    cargandoCarrito: false, cartItems: [], activeStep: 0, pagoPreparado: false,
    carritoCancelado: false, pedidoConfirmado: null, retornoPago: {}, ...overrides,
  });
  assert.equal(show({}), true);
  assert.equal(show({ carritoCancelado: true, activeStep: 1, pagoPreparado: true }), true);
  for (const input of [
    { cargandoCarrito: true }, { cartItems: [{}] }, { activeStep: 2 },
    { pedidoConfirmado: {} }, { retornoPago: { transactionId: 'pago' } },
    { activeStep: 1, pagoPreparado: true },
  ]) assert.equal(show(input), false);
});
