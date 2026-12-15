// Compara la pantalla de carga anterior con la distribuida en cada estado y cubre el destino inicial de "/".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { cargar, montar } from './helpers/montarConReact.mjs';

const evaluar = (ruta, modulos) => {
  const codigo = ts.transpileModule(readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName: 'anterior.tsx',
  }).outputText;
  const exports = {};
  new Function('exports', 'require', 'window', codigo)(exports, (n) => {
    assert.ok(n in modulos, `import sin simular: ${n}`);
    return Object.assign(modulos[n], { __esModule: true });
  }, globalThis.__ventana);
  return exports;
};

/** Sustitutos comunes: `useState` entrega en orden los estados de la escena y los efectos no corren. */
const bordes = (escena, cambios, cola = [escena.fondo, escena.logo, escena.consultado, escena.roto, undefined]) => {
  return {
    react: {
      useState: (inicial) => {
        const valor = cola.shift();
        const actual = valor === undefined ? (typeof inicial === 'function' ? inicial() : inicial) : valor;
        return [actual, (v) => cambios.push(v)];
      },
      useEffect: () => {},
    },
    'react/jsx-runtime': { ...jsxRuntime },
    '@/app/hooks/useImagenPrecargada': { useImagenPrecargada: () => escena.fondoListo },
    '@/app/services/brandingWidget': { obtenerBrandingPublico: async () => null },
    '@/app/services/splashLogoService': { fetchSplashLogo: async () => null, peekSplashLogoUrl: () => null, resolveSplashLogoUrl: (v) => v },
    '@/app/utils/normalizeImageRenderUrl': { normalizeImageRenderUrl: (v) => v },
    '@/app/services/sesionService': { getAuthToken: () => escena.token },
    '@/app/presentation/components/common/ImagenDinamica': {
      default: (props) => jsxRuntime.jsx('img', { src: props.src, alt: props.alt, className: props.className }),
    },
  };
};

const escenas = [];
for (const [fondo, fondoListo] of [['', ''], ['/f.png', ''], ['/f.png', '/f.png']]) {
  for (const [logo, consultado, roto] of [[null, false, false], ['/l.png', false, false], ['/l.png', true, false], ['/l.png', true, true], [null, true, false]]) {
    for (const [pathname, token] of [['/', 'x'], ['/admin/inicio', 'x'], ['/admin/inicio', ''], ['/public/render/home', 'x'], ['/Registro', 'x'], ['/login', 'x']]) {
      escenas.push({ fondo, fondoListo, logo, consultado, roto, pathname, token });
    }
  }
}

test('la pantalla distribuida pinta el mismo HTML que la anterior en todos los estados', () => {
  for (const escena of escenas) {
    globalThis.__ventana = { location: { pathname: escena.pathname } };
    const sustitutos = bordes(escena, []);
    const hookAnterior = evaluar('tests/fixtures/PantallaCargaAnteriorHook.txt', sustitutos);
    const Anterior = evaluar('tests/fixtures/PantallaCargaAnterior.txt', {
      ...sustitutos,
      '@/app/hooks/publicas/useLoadingScreen': { ...hookAnterior },
    }).default;
    const antes = renderToStaticMarkup(jsxRuntime.jsx(Anterior, {}));

    // El hook actual no guarda «ya se consultó»: la dirección del logo solo existe una vez consultada.
    const actuales = [escena.fondo, escena.consultado ? escena.logo : null, escena.roto, undefined];
    const Actual = cargar('src/app/presentation/components/common/LoadingScreen.tsx', bordes(escena, [], actuales), { window: globalThis.__ventana }).default;
    const despues = renderToStaticMarkup(jsxRuntime.jsx(Actual, {}));

    assert.equal(despues, antes, JSON.stringify(escena));
  }
});

test('un logo que no descarga se marca como roto', () => {
  const cambios = [];
  const escena = { fondo: '', fondoListo: '', logo: '/l.png', consultado: true, roto: false, token: 'x' };
  const { useLoadingScreen } = cargar('src/app/hooks/publicas/useLoadingScreen.ts', bordes(escena, cambios, ['', '/l.png', false, undefined]), { window: { location: { pathname: '/' } } });
  const vista = useLoadingScreen();
  assert.equal(vista.logoSrc, '/l.png');
  vista.onLogoError();
  assert.deepEqual(cambios, [true]);
});

const montarPantalla = async ({ cache = null, branding, logo }) => {
  const sustitutos = bordes({ token: 'x', fondoListo: '' }, []);
  delete sustitutos.react;
  delete sustitutos['react/jsx-runtime'];
  sustitutos['@/app/services/brandingWidget'] = { obtenerBrandingPublico: branding };
  sustitutos['@/app/services/splashLogoService'] = { fetchSplashLogo: logo, peekSplashLogoUrl: () => cache, resolveSplashLogoUrl: (v) => v };
  const { useLoadingScreen } = cargar('src/app/hooks/publicas/useLoadingScreen.ts', sustitutos, { window: { location: { pathname: '/' } } });
  const montaje = await montar(() => useLoadingScreen());
  await montaje.actuar(async () => {});
  return montaje;
};
const nunca = () => new Promise(() => {});

test('el logo se muestra sin esperar al fondo, y el fondo sin esperar al logo', async () => {
  const conLogo = await montarPantalla({ branding: nunca, logo: async () => ({ logo: '/l.png' }) });
  assert.equal(conLogo.actual.logoSrc, '/l.png');
  assert.equal(conLogo.actual.mostrarVelo, false);
  await conLogo.desmontar();

  const conFondo = await montarPantalla({ branding: async () => ({ widgets: { loadingBackground: { imageUrl: '/f.png' } } }), logo: nunca });
  assert.equal(conFondo.actual.mostrarVelo, true);
  assert.equal(conFondo.actual.logoSrc, null);
  await conFondo.desmontar();
});

test('un logo ya consultado se pinta desde el primer render', async () => {
  const montaje = await montarPantalla({ cache: '/c.png', branding: nunca, logo: nunca });
  assert.equal(montaje.commits[0].logoSrc, '/c.png');
  await montaje.desmontar();
});

test('cambiar de dirección ya no tapa la pantalla con la carga', () => {
  assert.doesNotMatch(readFileSync('src/app/router/hooks/useLayoutRoutes.ts', 'utf8'), /showLoading|hideLoading/);
});

const destino = async ({ user, privada, guardada = '' }) => {
  const { useDestinoInicial } = cargar('src/app/router/hooks/useDestinoInicial.ts', {
    '@/app/services/routeService': { getPrivateHomeRoute: privada ?? (async () => { throw new Error('no debe consultarse'); }), readCachedPrivateHomeRoute: () => guardada },
    '@/app/services/governedNavigation': { getGovernedPublicHomePath: () => '/publico' },
  });
  const montaje = await montar(() => useDestinoInicial(user));
  await montaje.actuar(async () => {});
  const actual = montaje.actual;
  await montaje.desmontar();
  return actual;
};

test('la raíz va al inicio público sin sesión y al privado con sesión', async () => {
  assert.equal(await destino({ user: null }), '/publico');
  const user = { id: 1 };
  assert.equal(await destino({ user, privada: async () => ' /admin/a ' }), '/admin/a');
  assert.equal(await destino({ user, privada: async () => '', guardada: '/admin/b' }), '/admin/b');
  assert.equal(await destino({ user, privada: async () => { throw new Error('sin red'); }, guardada: '/admin/c' }), '/admin/c');
  assert.equal(await destino({ user, privada: async () => { throw new Error('sin red'); } }), '/publico');
});
