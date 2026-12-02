import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/presentation/components/admin/adminSidebarFiltro.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { filtrarNodosFormulario, normalizarTextoFiltro } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

const nodo = (id, label, path, tipoNodo, children = []) => ({ id, label, path, tipoNodo, children });
const arbol = [
  nodo('suite', 'Vistas publicas', '/public', 'SUITE', [
    nodo('mod', 'parametrizar estado', '/public/render', 'MODULO', [
      nodo('f1', 'Estado sistema', '/public/render/estado-sistema', 'FORMULARIO', [
        nodo('s1', 'Configuración del sistema', '/public/render/estado-sistema/configuracion-del-sistema', 'SUBFORMULARIO'),
        nodo('s2', 'Panel de parametrizacion', '/public/render/estado-sistema/panel', 'subformulario'),
      ]),
      nodo('f2', 'Login', '/public/render/login', 'FORMULARIO'),
    ]),
  ]),
];

test('sin texto no lista nada (el menú muestra el árbol normal)', () => {
  assert.deepEqual(filtrarNodosFormulario(arbol, ''), []);
  assert.deepEqual(filtrarNodosFormulario(arbol, '   '), []);
});

test('solo lista FORMULARIO y SUBFORMULARIO, nunca SUITE ni MODULO aunque coincidan', () => {
  const ids = filtrarNodosFormulario(arbol, 'render').map((n) => n.id);
  assert.deepEqual(ids, ['f1', 's1', 's2', 'f2']);
  assert.ok(!ids.includes('suite') && !ids.includes('mod'));
  assert.deepEqual(filtrarNodosFormulario(arbol, 'vistas publicas'), []);
});

test('filtra por nombre y por path, sin importar mayúsculas ni tildes', () => {
  assert.deepEqual(filtrarNodosFormulario(arbol, 'CONFIGURACION').map((n) => n.id), ['s1']);
  assert.deepEqual(filtrarNodosFormulario(arbol, 'configuración').map((n) => n.id), ['s1']);
  assert.deepEqual(filtrarNodosFormulario(arbol, '/render/login').map((n) => n.id), ['f2']);
  assert.deepEqual(filtrarNodosFormulario(arbol, 'login').map((n) => n.id), ['f2']);
});

test('varias palabras deben aparecer todas entre nombre y path', () => {
  assert.deepEqual(filtrarNodosFormulario(arbol, 'estado panel').map((n) => n.id), ['s2']);
  assert.deepEqual(filtrarNodosFormulario(arbol, 'estado inexistente'), []);
});

test('devuelve los nodos sin hijos y sin modificar el árbol original', () => {
  const [formulario] = filtrarNodosFormulario(arbol, 'estado-sistema');
  assert.equal(formulario.id, 'f1');
  assert.deepEqual(formulario.children, []);
  assert.equal(arbol[0].children[0].children[0].children.length, 2);
});

test('normalizarTextoFiltro quita tildes y pasa a minúsculas', () => {
  assert.equal(normalizarTextoFiltro('  Configuración  '), 'configuracion');
  assert.equal(normalizarTextoFiltro(null), '');
});

test('con tipoNodo heredado "MABS" usa el código del catálogo (tipoNodoCodigo)', () => {
  const real = [
    { id: 'm', label: 'Estado modulo', path: '/public/render', tipoNodo: 'MABS', tipoNodoCodigo: 'MODULO', children: [
      { id: 'a', label: 'Estado sistema', path: '/public/render/estado-sistema', tipoNodo: 'MABS', tipoNodoCodigo: 'FORMULARIO', children: [
        { id: 'b', label: 'Configuracion', path: '/public/render/estado-sistema/config', tipoNodo: 'MABS', tipoNodoCodigo: 'SUBFORMULARIO', children: [] },
      ] },
    ] },
  ];
  assert.deepEqual(filtrarNodosFormulario(real, 'es').map((n) => n.id), ['a', 'b']);
  assert.deepEqual(filtrarNodosFormulario(real, 'estado modulo'), []);
});

test('sin tipoNodoCodigo y con tipoNodo "MABS" no lista nada (no se adivina el tipo)', () => {
  const legado = [{ id: 'x', label: 'Estado', path: '/estado', tipoNodo: 'MABS', children: [] }];
  assert.deepEqual(filtrarNodosFormulario(legado, 'estado'), []);
});
