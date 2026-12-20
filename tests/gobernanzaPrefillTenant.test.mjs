import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const codigo = ts.transpileModule(readFileSync('src/app/hooks/gobernanza/useGobernanzaCargaEffects.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;

/** Ejecuta el efecto de precarga con el formulario en el contexto dado y devuelve lo consultado y guardado. */
async function precargar(contexto) {
  const consultados = [];
  let formData = { 'tenant-actualizar-global': { id: 'pid2_tenant' } };
  const stubs = {
    react: { useEffect: (efecto) => efecto() },
    '@/app/hooks/gobernanza/useEfectoDependenciasExternas': { useEfectoDependenciasExternas: (efecto) => efecto() },
    './useEfectoDependenciasExternas': { useEfectoDependenciasExternas: (efecto) => efecto() },
    'react-toastify': { toast: { error: () => {} } },
    '@/app/services/admin/parametrosGobernanzaService': {
      getCreacionUsuTenantSuperadminFormulario: async (id) => { consultados.push(id); return { data: { labels: {} } }; },
    },
    '@/app/services/gobernanza/support/tenantGlobalSelectHelpers': { tenantGlobalFormularioToFieldMap: () => ({ nombre: 'guardado' }) },
    '@/app/utils/entityPublicId': { isOpaqueDocumentId: () => true },
  };
  const exports = {};
  vm.runInNewContext(codigo, { exports, require: (nombre) => stubs[nombre] ?? {} });
  exports.useGobernanzaPrefillActualizarTenantEffect(() => ({
    endpointModal: null, useModuloInlineFlow: false, inlineModuloMenu: {}, singleFormInline: false, availableEndpoints: [],
    tenantActualizarLoadedIdRef: { current: '' }, formData, setTenantActualizarPrefillLoading: () => {},
    tenantActualizarLabelsRef: { current: {} }, setFormData: (cambio) => { formData = cambio(formData); },
    ...contexto,
  }), []);
  await new Promise((resolver) => setImmediate(resolver));
  return { consultados, nombre: formData['tenant-actualizar-global'].nombre };
}

const activo = { id: 'tenant-actualizar-global' };
for (const [modo, contexto] of Object.entries({
  'en modal': { endpointModal: activo },
  'en pestaña en línea': { useModuloInlineFlow: true, inlineModuloMenu: { activeEndpoint: activo } },
  'como formulario único': { singleFormInline: true, availableEndpoints: [activo] },
})) {
  test(`actualizar tenant SA ${modo} precarga la información guardada`, async () => {
    assert.deepEqual(await precargar(contexto), { consultados: ['pid2_tenant'], nombre: 'guardado' });
  });
}

test('con otro formulario activo no consulta ni modifica nada', async () => {
  const contexto = { useModuloInlineFlow: true, inlineModuloMenu: { activeEndpoint: { id: 'tenant-crear-global' } } };
  assert.deepEqual(await precargar(contexto), { consultados: [], nombre: undefined });
});
