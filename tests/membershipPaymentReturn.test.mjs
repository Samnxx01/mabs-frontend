import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';

const transpile = (file) => ts.transpileModule(readFileSync(file, 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

const saved = new Map();
const context = vm.createContext({ URLSearchParams, Date, CHECKOUT_PAYMENT_PATH: '/public/render/finalizar-compra',
  sessionStorage: { getItem: (key) => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) } });
vm.runInContext(transpile('src/app/utils/membershipPaymentReturn.ts') + '\nglobalThis.payment = { persistMembershipPaymentReturn, readMembershipPaymentReturn };', context);
vm.runInContext(transpile('src/app/utils/wompiRetornoRedirect.ts') + '\nglobalThis.redirect = { esRetornoMembresiaWompi, esRutaMembresiaWompi, buildRutaMembresiaRetornoWompi, buildRutaCheckoutRetornoWompi };', context);

test('recupera el contexto de membresia sin confiar en el estado enviado por la URL', () => {
  context.payment.persistMembershipPaymentReturn({ token: 'referido', reference: 'MABS-ref', email: 'cuenta@example.com', metodoPago: 'pse', compraConSesion: true });
  const retorno = context.payment.readMembershipPaymentReturn('?flow=membresia&wompi=retorno&reference=MABS-ref&status=APPROVED');
  assert.equal(retorno.reference, 'MABS-ref');
  assert.equal(retorno.token, 'referido');
  assert.equal(retorno.status, undefined);
  assert.equal(context.payment.readMembershipPaymentReturn('?flow=membresia&wompi=retorno&reference=otra'), null);
  assert.equal(context.payment.readMembershipPaymentReturn('?flow=productos&wompi=retorno'), null);
});

test('el retorno de membresia y el de productos conservan destinos independientes', () => {
  const search = '?flow=membresia&wompi=retorno&reference=MABS-ref';
  assert.equal(context.redirect.esRetornoMembresiaWompi(search), true);
  assert.equal(context.redirect.esRutaMembresiaWompi('/membresia/pago'), true);
  assert.equal(context.redirect.esRutaMembresiaWompi('/membresia/pago/token'), true);
  assert.equal(context.redirect.buildRutaMembresiaRetornoWompi(search), '/membresia/pago' + search);
  assert.equal(context.redirect.buildRutaCheckoutRetornoWompi('?id=producto'), '/public/render/finalizar-compra?id=producto');
});

test('un contexto vencido no se restaura', () => {
  const key = 'mabs-membership-payment-return';
  const value = JSON.parse(saved.get(key));
  value.createdAt = Date.now() - 25 * 60 * 60 * 1000;
  saved.set(key, JSON.stringify(value));
  assert.equal(context.payment.readMembershipPaymentReturn('?flow=membresia&wompi=retorno&reference=MABS-ref'), null);
});
