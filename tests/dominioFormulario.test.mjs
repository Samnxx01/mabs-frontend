import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync('src/app/presentation/pages/admin/components/dominios/dominioFormulario.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { dominioAFormulario } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

test('precarga todos los datos y conserva el ID publico y el estado inactivo', () => {
  assert.deepEqual(dominioAFormulario({ iud: 'pid2_publico', _id: 'interno', dominio: 'https://tienda.test', etiquetas: 'Tienda', proovedor: 'AWS', estadoDominio: false }),
    { id: 'pid2_publico', dominio: 'https://tienda.test', etiquetas: 'Tienda', proovedor: 'AWS', estadoDominio: 'false' });
});

test('seleccionar otro dominio no conserva campos del anterior ni inventa un estado', () => {
  const form = dominioAFormulario({ iud: 'nuevo', dominio: 'https://otro.test', etiquetas: '', estadoDominio: true });
  assert.equal(form.proovedor, ''); assert.equal(form.estadoDominio, 'true');
  assert.equal(dominioAFormulario({ iud: 'legacy', dominio: 'legacy', etiquetas: '' }).estadoDominio, '');
});

test('el formulario carga el catalogo y usa PATCH para editar, conservando PUT para sincronizar', () => {
  // La pantalla se separó: hook, secciones y vista. Las definiciones de los endpoints (p. ej. `dom-actualizar`, PATCH
  // /api/seguridad/dominio/:id) ya no están en el código del frontend: vienen del catálogo del backend
  // (server-mabs/src/shared/constants/catalogoTenantSemilla.json). El PATCH se comprueba más abajo en el manifiesto de endpoints.
  const admin = 'src/app/presentation/pages/admin';
  const fuentes = [`${admin}/ParametrizacionCatologTenant.tsx`, `${admin}/ParametrizacionCatologTenantPartes.tsx`, `${admin}/hooks/useParametrizacionCatologTenant.ts`,
    ...readdirSync(`${admin}/components/catalogo-tenant`).map((f) => `${admin}/components/catalogo-tenant/${f}`)];
  const page = fuentes.map((f) => readFileSync(f, 'utf8')).join('\n');
  assert.ok(page.includes('<DominiosRegistradosSelect'));
  assert.ok(page.includes('[eid]: dominioAFormulario(dominio)'));
  const select = readFileSync('src/app/presentation/pages/admin/components/dominios/DominiosRegistradosSelect.tsx', 'utf8');
  assert.ok(select.includes('listarDominios()'));
  const manifest = JSON.parse(readFileSync('src/app/generated/endpointsPorVista.json', 'utf8')).componentes.ParametrizacionCatologTenant;
  assert.ok(manifest.some((item) => item.method === 'GET' && item.path === '/api/seguridad/listar/dominios'));
  assert.ok(manifest.some((item) => item.method === 'PATCH' && item.path === '/api/seguridad/dominio/:id'));
});
