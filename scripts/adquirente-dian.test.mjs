// Reglas puras de «Consultar adquirente DIAN»: equivalencia con el catálogo, borrador del tercero y validación.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/facturacion/adquirenteDian.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { TIPOS_DOCUMENTO_ADQUIRENTE_DIAN, codigoCatalogoDesdeDian, borradorTerceroDesdeDian, errorEntradaAdquirente, mensajeErrorAdquirente } = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));

test('tipos de la guía DIAN: 12 códigos', () => {
  assert.deepEqual(plano(TIPOS_DOCUMENTO_ADQUIRENTE_DIAN.map((t) => t.codigo).sort()), ['11', '12', '13', '21', '22', '31', '41', '42', '47', '48', '50', '91']);
});
test('catálogo: por código numérico o abreviatura; vacío si no existe', () => {
  assert.equal(codigoCatalogoDesdeDian([{ codigo: 'CC' }, { codigo: 'NIT' }], '31'), 'NIT');
  assert.equal(codigoCatalogoDesdeDian([{ codigo: '13' }], '13'), '13');
  assert.equal(codigoCatalogoDesdeDian([{ codigo: 'cc' }], '13'), 'cc');
  assert.equal(codigoCatalogoDesdeDian([{ codigo: 'CC' }], '41'), '');
});
test('borrador: NIT como jurídica con razón social; cédula como natural', () => {
  assert.deepEqual(plano(borradorTerceroDesdeDian({ tipoDocumento: '31', numeroDocumento: '900', nombre: 'Empresa SAS', email: 'a@b.co' })),
    { tipoPersona: 'JURIDICA', tipoDocumento: '31', numeroDocumento: '900', nombreCompleto: '', razonSocial: 'Empresa SAS', email: 'a@b.co' });
  assert.equal(borradorTerceroDesdeDian({ tipoDocumento: '13', numeroDocumento: '1', nombre: 'Ana', email: '' }).nombreCompleto, 'Ana');
});
test('validación y mensajes', () => {
  assert.equal(errorEntradaAdquirente('99', '12345'), 'Selecciona el tipo de documento.');
  assert.ok(errorEntradaAdquirente('13', '1'));
  assert.equal(errorEntradaAdquirente('13', '1.234.567'), null);
  assert.match(mensajeErrorAdquirente('DIAN_ADQUIRENTE_NO_DISPONIBLE', 'x'), /manualmente/);
  assert.equal(mensajeErrorAdquirente(undefined, 'otro'), 'otro');
});
