import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync('src/app/hooks/useComprarMembresia.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

function hook({ correo = 'titular@example.com', destino = '/membresia/pago/token', renovacion = null, ok = true } = {}) {
  const navegaciones = [], errores = [], solicitudes = [];
  const context = vm.createContext({ URL, window: { location: { origin: 'https://tienda.test' } },
    useState: (value) => [value, () => {}],
    useAuth: () => ({ user: { correo } }), useLocation: () => ({ search: '?ref=ref' }), useNavigate: () => (url) => navegaciones.push(url),
    toast: { error: (value) => errores.push(value) },
    resolvePublicAttributionContext: (search) => search,
    resolverAccesoUnirmePipelineA: async (contexto) => { solicitudes.push(contexto); return { ok, path: destino }; },
  });
  vm.runInContext(`${code}\nglobalThis.hook = useComprarMembresia;`, context);
  return { api: context.hook({ renovacion }), navegaciones, errores, solicitudes };
}

test('la compra desde el aviso entra al checkout de la cuenta con su correo protegido', async () => {
  const ctx = hook(); await ctx.api.comprar();
  assert.equal(ctx.navegaciones[0], '/membresia/pago/token?compra=cuenta');
  assert.equal(ctx.solicitudes.length, 1);
});

test('una oferta valida conserva el enlace de renovacion y su membresia de origen', async () => {
  const ctx = hook({ renovacion: { disponible: true, enlace: '/membresia/pago/ref?flow=renovacion&membresiaOrigenId=miembro' } });
  await ctx.api.comprar();
  const url = new URL(ctx.navegaciones[0], 'https://tienda.test');
  assert.equal(url.searchParams.get('flow'), 'renovacion');
  assert.equal(url.searchParams.get('membresiaOrigenId'), 'miembro');
  assert.equal(url.searchParams.get('compra'), 'cuenta');
  assert.equal(ctx.solicitudes.length, 0);
});

test('sin correo, con acceso denegado o destino externo no navega', async () => {
  for (const options of [{ correo: '' }, { ok: false }, { destino: 'https://otro.test/pago' }]) {
    const ctx = hook(options); await ctx.api.comprar();
    assert.equal(ctx.navegaciones.length, 0);
    assert.equal(ctx.errores.length, 1);
  }
});

test('perfil y aviso comparten el flujo y el aviso solo ofrece compra cuando lo autoriza la respuesta', () => {
  for (const name of ['MembresiaPerfil', 'MembresiaRenovacionModal']) {
    assert.ok(readFileSync(`src/app/presentation/components/perfil/${name}.tsx`, 'utf8').includes('useComprarMembresia(datos)'));
  }
  const modal = readFileSync('src/app/presentation/components/perfil/MembresiaRenovacionModal.tsx', 'utf8');
  assert.ok(modal.includes('renovacion?.requiereCompra &&'));
});
