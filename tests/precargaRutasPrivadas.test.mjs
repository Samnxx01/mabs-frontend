import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function montar(auth) {
  const eventos = [], efectos = [], exports = {};
  const modulos = {
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
    'react': { Suspense: 'Suspense', useEffect: fn => efectos.push(fn) },
    'react-router-dom': { Navigate: 'Navigate', useLocation: () => ({ pathname: '/privada' }) },
    '@/app/presentation/components/common/Precarga': { default: 'Precarga' },
    '@/app/router/redireccionDiagnostico': { registrarRedireccion: (...args) => eventos.push(args) },
    '../providers/AuthProvider': { useAuth: () => auth },
    '@/app/services/acceso/permisosPantalla': { puedeEntrarPanelAdmin: rol => rol === 'admin' },
    '@/app/services/governedNavigation': { getGovernedLoginPath: () => '/login', getGovernedPublicHomePath: () => '/' },
  };
  const codigo = ts.transpileModule(readFileSync(new URL('../src/app/router/PrivateRoute.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(codigo.outputText, { exports, require: nombre => modulos[nombre] });
  const vista = exports.PrivateRoute({ children: 'pagina' });
  efectos.forEach(fn => fn()); return { vista, eventos };
}

test('restauracion pendiente presenta precarga sin navegar ni reportar rechazo', () => {
  const { vista, eventos } = montar({ loading: true, isAuthenticated: false, user: null });
  assert.equal(vista.type, 'Precarga'); assert.equal(eventos.length, 0);
});
test('sesion resuelta sin autenticacion redirige al login', () => {
  const { vista } = montar({ loading: false, isAuthenticated: false, user: null });
  assert.equal(vista.type, 'Navigate'); assert.equal(vista.props.to, '/login');
});
test('pagina privada autorizada tiene precarga visual mientras se descarga su modulo', () => {
  const { vista } = montar({ loading: false, isAuthenticated: true, user: { role: 'admin' } });
  assert.equal(vista.type, 'Suspense'); assert.equal(vista.props.fallback.type, 'Precarga');
  assert.equal(vista.props.children, 'pagina');
});
