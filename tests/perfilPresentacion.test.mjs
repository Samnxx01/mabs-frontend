import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fotoCode = ts.transpileModule(readFileSync('src/app/hooks/perfil/usePerfilFoto.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

const code = ts.transpileModule(readFileSync('src/app/hooks/perfil/usePerfil.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ').replace(/import\.meta\.env/g, '({})');

function montar() {
  const states = [], refs = [], effects = [], traza = [];
  let cursor = 0, refCursor = 0, effectCursor = 0;
  const auth = { user: { _id: 'u1', nombre: 'Ana' }, loading: false, isAuthenticated: true,
    logout: async () => traza.push(['logout']), syncClientProfile: (profile) => traza.push(['sync', profile]) };
  const profile = { _id: 'perfil-1' };
  const sandbox = vm.createContext({
    useAuth: () => auth,
    usePerfilRealtime: (enabled, callback, recurso = 'personal') => {
      if (recurso === 'personal') sandbox.refreshPerfil = enabled ? callback : null;
    },
    useNavigate: () => (path) => traza.push(['navigate', path]),
    useState(initial) {
      const i = cursor++;
      if (!(i in states)) states[i] = initial;
      return [states[i], (next) => { states[i] = typeof next === 'function' ? next(states[i]) : next; }];
    },
    useRef(initial) { const i = refCursor++; return refs[i] ||= { current: initial }; },
    useEffect(fn) { effects[effectCursor++] = fn; },
    toast: Object.fromEntries(['success', 'warning', 'error'].map((type) => [type, (message) => traza.push([type, message])])),
    getGovernedLoginPath: () => '/login-gobernado',
    getSeguridadRutasMisVistasMarco: async () => ({ data: [] }),
    getPerfilSeguridadVisualizandoUsuario: async () => ({ ok: true, perfil: profile }),
    mapPerfilClienteFromApi: (value) => value,
    getProfileImageBlobUrl: async () => 'blob:perfil',
    getProfileShippingAddress: async () => ({ direccion: null }),
    saveProfileShippingAddress: async (data) => { traza.push(['address', data]); return { direccion: { nomenclatura: data.direccion } }; },
    uploadProfileImage: async (data) => traza.push(['upload', data.get('img')]),
    URL: { createObjectURL: () => 'blob:preview', revokeObjectURL() {} },
    FormData,
    Date,
    console: { error() {} },
    setTimeout: (fn, delay) => { traza.push(['delay', delay]); fn(); },
  });
  vm.runInContext(`${fotoCode}\n${code}\nglobalThis.hook = usePerfil;`, sandbox);
  return { auth, traza, effects, render: () => { cursor = 0; refCursor = 0; effectCursor = 0; return sandbox.hook(); },
    count: () => effectCursor, refreshPerfil: () => sandbox.refreshPerfil?.() };
}

test('el aviso realtime recarga y sincroniza el perfil de la sesion', async () => {
  const m = montar();
  m.render();
  await m.refreshPerfil();
  assert.equal(m.render().clientProfile._id, 'perfil-1');
  assert.equal(m.traza.some(([type]) => type === 'sync'), true);
});

test('carga, ausencia de usuario y perfil conservan el orden de hooks y login gobernado', () => {
  const m = montar();
  m.auth.loading = true;
  m.render();
  const count = m.count();
  m.auth.loading = false;
  m.auth.user = null;
  m.render();
  assert.equal(m.count(), count);
  m.effects[1]();
  assert.deepEqual(m.traza, [['navigate', '/login-gobernado']]);
});

test('direccion exige perfil y nomenclatura; al guardar mantiene el contrato del servicio', async () => {
  const m = montar();
  m.render().handleEditAddress();
  assert.equal(m.render().isEditingAddress, false);
  await m.render().handleProfileUpdate({ _id: 'perfil-1' });
  m.render().handleEditAddress();
  assert.equal(m.render().isEditingAddress, true);
  let focused = false;
  m.render().direccionRef.current = { value: '  ', focus: () => { focused = true; } };
  await m.render().handleSaveAddress();
  assert.equal(focused, true);
  assert.equal(m.traza.some(([type]) => type === 'address'), false);
  m.render().direccionRef.current.value = '  Calle 10 20-30  ';
  await m.render().handleSaveAddress();
  assert.equal(m.traza.find(([type]) => type === 'address')[1].direccion, 'Calle 10 20-30');
  assert.equal(m.render().shippingAddress.nomenclatura, 'Calle 10 20-30');
  assert.equal(m.render().isEditingAddress, false);
  assert.equal(m.render().addressSaving, false);
});

test('foto conserva vista previa, campo img y limpieza tras subir', async () => {
  const m = montar();
  await m.render().handleUploadImage();
  assert.equal(m.traza.some(([type]) => type === 'upload'), false);
  m.render().handleFileSelect({ target: { files: [new Blob(['imagen'])] } });
  assert.equal(m.render().previewImage, 'blob:preview');
  assert.equal(m.render().openPhotoDialog, true);
  await m.render().handleUploadImage();
  assert.equal(m.traza.find(([type]) => type === 'upload')[1].size, 6);
  assert.equal(m.render().imageFile, null);
  assert.equal(m.render().previewImage, null);
  assert.equal(m.render().isUploading, false);
});

test('cerrar sesion conserva logout y redireccion diferida', async () => {
  const m = montar();
  m.render().confirmLogout();
  assert.equal(m.render().openConfirmDialog, true);
  await m.render().handlePerformLogout();
  assert.equal(m.render().openConfirmDialog, false);
  assert.deepEqual(m.traza.filter(([type]) => ['logout', 'delay', 'navigate'].includes(type)), [
    ['logout'], ['delay', 500], ['navigate', '/login-gobernado'],
  ]);
});
