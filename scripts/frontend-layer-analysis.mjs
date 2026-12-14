import ts from 'typescript';

// Analiza sintaxis real: ignora comentarios y reconoce alias, reexports e imports dinámicos.
export function analizarModulo(source, filename = 'module.tsx') {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const dependencias = [];
  const http = [];
  let estados = 0;
  const clientes = new Set(['fetch', 'apiFetch', 'apiFetchPublic', 'axiosClient']);
  const agregar = (literal) => {
    if (literal && ts.isStringLiteralLike(literal)) {
      dependencias.push({ destino: literal.text, linea: ast.getLineAndCharacterOfPosition(literal.getStart(ast)).line + 1 });
    }
  };
  function visitar(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) agregar(node.moduleSpecifier);
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) agregar(node.argument.literal);
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      if (node.moduleSpecifier.text === 'axios' && clause?.name) clientes.add(clause.name.text);
      if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        for (const binding of clause.namedBindings.elements) {
          if (clientes.has((binding.propertyName || binding.name).text)) clientes.add(binding.name.text);
        }
      }
    }
    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) agregar(node.arguments[0]);
      const expr = node.expression;
      const nombre = ts.isIdentifier(expr) ? expr.text : ts.isPropertyAccessExpression(expr) ? expr.name.text : '';
      if (nombre === 'useState') estados++;
      const cliente = ts.isPropertyAccessExpression(expr) ? expr.expression.getText(ast) : nombre;
      if (clientes.has(cliente) || (cliente === 'window' && nombre === 'fetch')) {
        http.push(ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1);
      }
    }
    ts.forEachChild(node, visitar);
  }
  visitar(ast);
  return { dependencias, http, estados, lineas: source.split('\n').length };
}
