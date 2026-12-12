import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const base = 'src/app/presentation/pages/admin/ParametrizacionMembresia/';
for (const archivo of ['Configuracionmembresia.tsx', 'Gestionmonedas.tsx', 'Zonacritica.tsx', 'comisiones/Comisiones.tsx', '../SociedadesCorporativas.tsx', '../SectorIndustriaEmpresa.tsx', '../DireccionCorporativa.tsx', '../Inventario.tsx', '../GestionProductos.tsx']) {
    test(`${archivo}: la vista delega el comportamiento al hook y solo renderiza`, () => {
        const source = ts.createSourceFile(archivo, readFileSync(base + archivo, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        assert.equal(source.parseDiagnostics.length, 0);
        const componente = source.statements.find(node => ts.isFunctionDeclaration(node)
            && node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword));
        assert.ok(componente?.body);
        function contieneJsx(node) {
            if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return true;
            let contiene = false;
            ts.forEachChild(node, child => { if (contieneJsx(child)) contiene = true; });
            return contiene;
        }
        // Nombres que guardan el resultado de un hook (`const modelo = useX()`): desestructurarlos es solo seleccionar propiedades.
        const resultadosDeHook = new Set();
        for (const statement of componente.body.statements) {
            if (ts.isReturnStatement(statement)) continue;
            if (ts.isIfStatement(statement)) {
                assert.equal(statement.expression.getText(source), 'loading', 'Solo se permiten guardas de carga visual');
                assert.ok(contieneJsx(statement.thenStatement));
                continue;
            }
            assert.ok(ts.isVariableStatement(statement), 'La orquestación debe vivir fuera de la vista');
            for (const declaration of statement.declarationList.declarations) {
                if (declaration.initializer && ts.isArrowFunction(declaration.initializer)) {
                    assert.ok(contieneJsx(declaration.initializer), 'Los helpers locales de la vista deben renderizar JSX');
                    continue;
                }
                if (declaration.initializer && ts.isIdentifier(declaration.initializer) && ts.isObjectBindingPattern(declaration.name)) {
                    assert.ok(resultadosDeHook.has(declaration.initializer.text), 'Solo se puede desestructurar el resultado de un hook');
                    continue;
                }
                assert.ok(declaration.initializer && ts.isCallExpression(declaration.initializer));
                assert.match(declaration.initializer.expression.getText(source), /^use[A-Z]/);
                if (ts.isIdentifier(declaration.name)) resultadosDeHook.add(declaration.name.text);
            }
        }
        const prohibidas = new Set(['useState', 'useEffect', 'useCallback', 'useMemo', 'fetch', 'apiFetch', 'apiFetchPublic']);
        function revisar(node) {
            assert.ok(!ts.isAwaitExpression(node), 'Las operaciones asíncronas deben delegarse');
            if (ts.isCallExpression(node)) assert.ok(!prohibidas.has(node.expression.getText(source)), 'La vista no debe gestionar efectos, estado ni HTTP');
            ts.forEachChild(node, revisar);
        }
        revisar(componente.body);
    });
}
