import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const excluded = new Set(['node_modules', '.next', 'coverage', 'playwright-report', 'test-results']);
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return excluded.has(entry.name) ? [] : files(join(dir, entry.name));
    return entry.isFile() && /\.(?:[cm]?[jt]s|tsx|jsx)$/.test(entry.name) ? [join(dir, entry.name)] : [];
  });
}
function violations(text, name) {
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const aliases = new Set(['io']);
  const hits = [];
  function literal(node) {
    while (node && (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node))) node = node.expression;
    return !!node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node));
  }
  function collect(node) {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier.text === 'socket.io-client') {
      const bindings = node.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) for (const element of bindings.elements) {
        if ((element.propertyName ?? element.name).text === 'io') aliases.add(element.name.text);
      }
    }
    if (ts.isBindingElement(node) && (node.propertyName ?? node.name).getText(source) === 'io' && ts.isIdentifier(node.name)) aliases.add(node.name.text);
    ts.forEachChild(node, collect);
  }
  collect(source);
  function visit(node) {
    if (ts.isCallExpression(node) && ((ts.isIdentifier(node.expression) && aliases.has(node.expression.text)) || (ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'io'))) {
      const [namespace, options] = node.arguments;
      if (literal(namespace)) hits.push(`literal namespace at line ${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`);
      if (options && ts.isObjectLiteralExpression(options)) for (const property of options.properties) {
        if (ts.isPropertyAssignment(property) && property.name.getText(source).replace(/^['"]|['"]$/g, '') === 'path' && literal(property.initializer)) hits.push(`literal path at line ${source.getLineAndCharacterOfPosition(property.getStart(source)).line + 1}`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return hits;
}

test('guard detects literal Socket.IO namespace and path, including aliases and templates', () => {
  assert.equal(violations("io('/realtime', { path: '/socket.io' })", 'a.ts').length, 2);
  assert.equal(violations("import { io as connect } from 'socket.io-client'; connect(url, { path: `/backend/socket.io` })", 'a.ts').length, 1);
  assert.equal(violations('io(url, { path, transports: ["websocket"] })', 'a.ts').length, 0);
});

test('Socket.IO calls use configured namespace and path outside realtime config', () => {
  const all = files(root).filter((file) => relative(root, file) !== 'lib/live-realtime.ts');
  const failures = all.flatMap((file) => violations(readFileSync(file, 'utf8'), file).map((hit) => `${relative(root, file)}: ${hit}`));
  assert.deepEqual(failures, []);
});
