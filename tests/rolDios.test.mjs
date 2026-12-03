// Fija las variantes de «¿es DIOS?» y las reglas por rol sacadas de los componentes.
// Cada `orig*` es la expresión LITERAL que estaba en el componente: se compara con el helper sobre entradas aleatorias.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const d = await cargarServicio('src/app/utils/esDios.ts');
const p = await cargarServicio('src/app/services/acceso/permisosPantalla.ts');
const g = await cargarServicio('src/app/services/gobernanza/reglasRolDios.ts');
const h = await cargarServicio('src/app/services/gobernanza/support/parametrosGobernanzaPureHelpers.ts');
const diag = await cargarServicio('src/app/utils/diagnosticoPermisos.ts');
const plano = (x) => JSON.parse(JSON.stringify(x ?? null));

let semilla = 20261202;
const azar = (n) => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return Math.floor((semilla / 2147483648) * n); };
const elegir = (lista) => lista[azar(lista.length)];
const VALORES = [
  'DIOS', 'dios', 'Dios', ' DIOS ', 'dios\n', 'Dios_Raiz', 'DIOS-RAIZ', 'DI OS', 'ADMIN', 'DESARROLLADOR', 'admin',
  '', '   ', undefined, null, 0, 1, NaN, false, true, {}, { nombre: 'DIOS' }, ['DIOS'], { toString: () => 'dios' },
];
const usuarioAleatorio = () => {
  if (azar(10) === 0) return elegir([null, undefined, 'DIOS', 0, {}]);
  const u = {};
  if (azar(2)) u.rol = elegir(VALORES);
  if (azar(2)) u.role = elegir(VALORES);
  if (azar(3) === 0) u.rolInfo = elegir([null, {}, { nombre: elegir(VALORES) }]);
  if (azar(3) === 0) u.auth = elegir([null, {}, { rol: { nombre: elegir(VALORES) } }, { tenantScope: { rol: { nombre: elegir(VALORES) } } }]);
  if (azar(3) === 0) u.usuarioPrincipalRol = elegir([true, false, 'true', 1, undefined]);
  return u;
};

test('casos fijos de cada variante de normalización', () => {
  const casos = [
    // valor, recortado, sinRecortar, exacto
    ['DIOS', true, true, true],
    ['dios', true, true, false],
    [' DIOS ', true, false, false],
    ['Dios_Raiz', false, false, false],
    [undefined, false, false, false],
    [null, false, false, false],
    [{ nombre: 'DIOS' }, false, false, false],
    [['DIOS'], true, true, false],
    [{ toString: () => 'dios' }, true, true, false],
  ];
  for (const [v, recortado, sinRecortar, exacto] of casos) {
    assert.equal(d.esRolDiosRecortado(v), recortado, `recortado ${String(v)}`);
    assert.equal(d.esRolDiosSinRecortar(v), sinRecortar, `sinRecortar ${String(v)}`);
    assert.equal(d.esRolDiosExacto(v), exacto, `exacto ${String(v)}`);
  }
  // La sesión multi-campo recorta, pero solo acepta cadenas.
  assert.equal(d.esUsuarioDios({ auth: { tenantScope: { rol: { nombre: ' dios ' } } } }), true);
  assert.equal(d.esUsuarioDios({ role: ['DIOS'] }), false);
  // El rol principal usa `rol` solo si `role` es nulo, y no recorta.
  assert.equal(d.esRolPrincipalSesionDios({ role: '', rol: 'DIOS' }), false);
  assert.equal(d.esRolPrincipalSesionDios({ role: null, rol: 'dios' }), true);
  assert.equal(d.esRolPrincipalSesionDios({ role: ' DIOS ' }), false);
});

test('cada helper equivale a la expresión original (aleatorio)', () => {
  for (let i = 0; i < 6000; i++) {
    const v = elegir(VALORES);
    const user = usuarioAleatorio();
    const u = user;
    const origMulti = [u?.rolInfo?.nombre, u?.auth?.rol?.nombre, u?.auth?.tenantScope?.rol?.nombre, u?.rol, u?.role]
      .some((valor) => typeof valor === 'string' && valor.trim().toUpperCase() === 'DIOS');
    const origReglasCrear = Object.values(diag.rolesDeSesion(user)).some((rol) => String(rol || '').toUpperCase() === 'DIOS');
    const origPrincipal = String(user?.role ?? user?.rol ?? '').toUpperCase() === 'DIOS';

    assert.equal(d.esUsuarioDios(user), origMulti);
    assert.equal(d.esUsuarioDios(user), origReglasCrear);
    assert.equal(d.esRolPrincipalSesionDios(user), origPrincipal);
    assert.equal(d.esRolDiosRecortado(v), String(v || '').trim().toUpperCase() === 'DIOS');
    assert.equal(d.esRolDiosSinRecortar(v), String(v).toUpperCase() === 'DIOS');
    assert.equal(d.esRolDiosExacto(v), v === 'DIOS');

    assert.equal(p.puedeDesbloquearFormularios(user), Boolean(user) && (origMulti || u?.usuarioPrincipalRol === true));
    for (const requireAdmin of [true, false]) {
      assert.equal(
        requireAdmin && !p.puedeEntrarPanelAdmin(user?.role),
        requireAdmin && user?.role !== 'ADMIN' && user?.role !== 'DESARROLLADOR' && user?.role !== 'DIOS',
      );
    }
  }
});

const IDS = ['sa1', ' sa1 ', 'sa2', '', undefined, null];
const filaAleatoria = () => elegir([undefined, null, { tenantSuperAdminId: elegir(IDS), codigoPadre: elegir([undefined, null, '', '  ', 'p', 0, 1]) }]);

test('las dos definiciones de DIOS raíz difieren y equivalen a sus originales', () => {
  const vacio = [{ tenantSuperAdminId: 'sa1', codigoPadre: '' }];
  assert.equal(g.esActorDiosRaizPorAlgunaFila('dios', vacio, 'sa1'), true);
  assert.equal(g.esActorDiosRaizPorPrimeraFila('dios', vacio[0]), false);

  for (let i = 0; i < 4000; i++) {
    const rol = elegir(VALORES);
    const filas = Array.from({ length: azar(4) }, filaAleatoria);
    const sa = elegir(['sa1', 'sa2', '']);
    const fila = filaAleatoria();
    assert.equal(
      g.esActorDiosRaizPorAlgunaFila(rol, filas, sa),
      String(rol || '').trim().toUpperCase() === 'DIOS'
        && filas.some((f) => String(f?.tenantSuperAdminId || '').trim() === sa && !String(f?.codigoPadre || '').trim()),
    );
    assert.equal(
      g.esActorDiosRaizPorPrimeraFila(rol, fila),
      String(rol || '').trim().toUpperCase() === 'DIOS' && Boolean(fila) && fila?.codigoPadre == null,
    );
    const opciones = Array.from({ length: azar(5) }, (_, n) => ({ id: String(n), rol: elegir(VALORES) }));
    const bloquea = azar(2) === 0;
    assert.deepEqual(
      g.opcionesRolSegunBloqueoDios(opciones, bloquea),
      opciones.filter((opt) => !bloquea || String(opt.rol || '').trim().toUpperCase() !== 'DIOS'),
    );
  }
});

// Copia literal del filtro que estaba dentro de GobernanzaFormFieldsInner.
function origNiveles(opts, actorEsDios, actorEsTenantSuperAdmin, actorEsTenantGlobal, actorEsTenantCorporativo) {
  const filtered = opts.filter((opt) => {
    const { esLibre, esTenantCorporativo } = h.resolverNvlGeneracionMeta(opt);
    if (!actorEsDios && h.resolverNvlGeneracionMeta(opt).nvlNum === 0) return false;
    if (actorEsTenantSuperAdmin()) return true;
    if (actorEsTenantGlobal) return !esLibre;
    if (actorEsTenantCorporativo) return esTenantCorporativo;
    return !esLibre;
  });
  if (filtered.length > 0) return filtered;
  const sinLibre = opts.filter((opt) => !h.resolverNvlGeneracionMeta(opt).esLibre);
  if (!actorEsDios) return sinLibre;
  return sinLibre.length > 0 ? sinLibre : opts;
}

test('filtro de niveles de generación por alcance', () => {
  const opcion = (n) => ({
    id: String(n),
    label: elegir(['LIBRE', 'DIOS', 'Tenant global', 'Tenant corporativo', 'NVL 0', 'NVL 1', 'NVL 2', '', 'otro']),
    meta: elegir([undefined, {}, { nvl: elegir(['0', '1', '2', '', 'x']) }, { nvl: elegir(['0', '1', '2']), tipo: elegir(['LIBRE', 'TENANT_GLOBAL', 'TENANT_CORPORATIVO']) }]),
  });
  for (let i = 0; i < 4000; i++) {
    const opts = Array.from({ length: azar(5) }, (_, n) => opcion(n));
    const esDios = azar(2) === 0;
    const sa = azar(3) === 0;
    const tg = azar(2) === 0;
    const co = azar(2) === 0;
    assert.deepEqual(
      plano(g.filtrarNivelesPorScope(opts, { esDios, esTenantSuperAdmin: () => sa, esTenantGlobal: tg, esTenantCorporativo: co })),
      plano(origNiveles(opts, esDios, () => sa, tg, co)),
    );
  }
});

test('políticas visibles según la regla techo', () => {
  const idDe = (x) => String(x?.iud ?? '');
  const ID = ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', ' a ', 'a', '', undefined, null];
  for (let i = 0; i < 3000; i++) {
    const catalogo = Array.from({ length: azar(5) }, () => ({ iud: elegir(ID) }));
    const regla = elegir([null, undefined, {}, { politicasRuntimeIds: 'x' }, {
      politicasRuntimeIds: Array.from({ length: azar(4) }, () => elegir([elegir(ID), { iud: elegir(ID) }, { _id: elegir(ID) }, null])),
    }]);
    const raiz = azar(2) === 0;
    const ids = regla && !raiz
      ? (Array.isArray(regla?.politicasRuntimeIds) ? regla.politicasRuntimeIds : [])
        .map((item) => String(item?.iud ?? item?._id ?? item ?? '').trim())
        .filter(Boolean)
      : null;
    const listadas = ids
      ? catalogo.filter((x) => Boolean(idDe(x)) && ids.some((r) => r === idDe(x) || h.idsPermisoRefsCoinciden(r, idDe(x))))
      : catalogo;
    assert.deepEqual(plano(g.politicasSegunReglaTecho(regla, raiz, catalogo, idDe)), plano({ idsPoliticasRegla: ids, politicasListadas: listadas }));
  }
});
