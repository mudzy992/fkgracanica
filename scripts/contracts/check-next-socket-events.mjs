#!/usr/bin/env node
// Static Socket.IO client/mock call guard against the frozen gateway snapshot.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const snapshot = path.join(root, 'docs/migration/contracts/backend-routes.snapshot.json');

export function loadEventContract() {
  const gateway = JSON.parse(fs.readFileSync(snapshot, 'utf8')).socketGateways.find((g) => g.namespace === '/realtime');
  if (!gateway) throw new Error('Missing /realtime gateway in contract snapshot');
  return {
    inbound: new Set(gateway.inboundEvents.map((e) => e.event)),
    outbound: new Set(gateway.outboundEvents.map((e) => e.event)),
  };
}

export function checkSource(source, file, contract) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const ioNames = new Set();
  const socketTypes = new Set(['Socket']);
  const sockets = new Set();
  function collectImports(node) {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier.text === 'socket.io-client') {
      const bindings = node.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) for (const e of bindings.elements) {
        if ((e.propertyName ?? e.name).text === 'io') ioNames.add(e.name.text);
        if ((e.propertyName ?? e.name).text === 'Socket') socketTypes.add(e.name.text);
      }
    }
    // Dynamic import in a React effect: track both `const {io} = await import`
    // and aliased destructuring, so a client variable called `conn` is guarded.
    if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer) {
      const expression = ts.isAwaitExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (ts.isCallExpression(expression) && expression.expression.kind === ts.SyntaxKind.ImportKeyword &&
          expression.arguments.length === 1 && ts.isStringLiteral(expression.arguments[0]) && expression.arguments[0].text === 'socket.io-client') {
        for (const element of node.name.elements) {
          if (ts.isIdentifier(element.name) && (element.propertyName?.getText(ast) ?? element.name.text) === 'io') ioNames.add(element.name.text);
        }
      }
    }
    ts.forEachChild(node, collectImports);
  }
  collectImports(ast);
  function references(node, names) {
    let found = false;
    function scan(n) { if (ts.isIdentifier(n) && names.has(n.text)) found = true; else ts.forEachChild(n, scan); }
    if (node) scan(node);
    return found;
  }
  // Propagate simple aliases and Socket-typed useRef/parameters to a fixed
  // point, including socketRef.current receivers. This is still not a full
  // interprocedural type analysis, so retain explicit limits in triage.
  function collectBindings(node) {
    if ((ts.isVariableDeclaration(node) || ts.isParameter(node)) && ts.isIdentifier(node.name)) {
      if (/socket/i.test(node.name.text) || references(node.type, socketTypes) || references(node.initializer, socketTypes) || references(node.initializer, ioNames) || references(node.initializer, sockets)) sockets.add(node.name.text);
    }
    ts.forEachChild(node, collectBindings);
  }
  let previous = -1;
  while (previous !== sockets.size) { previous = sockets.size; collectBindings(ast); }
  const errors = [];
  const lifecycle = new Set(['connect', 'disconnect', 'connect_error']);
  function visit(node) {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === 'LiveRealtimeEventName') {
      const variants = ts.isUnionTypeNode(node.type) ? node.type.types : [node.type];
      for (const variant of variants) {
        const line = ast.getLineAndCharacterOfPosition(variant.getStart(ast)).line + 1;
        if (!ts.isLiteralTypeNode(variant) || !ts.isStringLiteral(variant.literal) || !contract.outbound.has(variant.literal.text)) {
          errors.push(`${file}:${line}: LiveRealtimeEventName variant ${variant.getText(ast)} is absent from outbound gateway snapshot`);
        }
      }
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const object = node.expression.expression;
      const receiver = ts.isIdentifier(object) ? object.text : ts.isPropertyAccessExpression(object) ? object.name.text : '';
      if ((sockets.has(receiver) || /socket/i.test(receiver) || references(object, sockets)) && ['emit', 'on', 'once', 'off', 'addListener', 'removeListener'].includes(method)) {
        const event = node.arguments[0];
        const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
        if (!event || !ts.isStringLiteralLike(event)) errors.push(`${file}:${line}: dynamic Socket.IO event is not verifiable`);
        else if (!(method !== 'emit' && lifecycle.has(event.text))) {
          const allowed = method === 'emit' ? contract.inbound : contract.outbound;
          if (!allowed.has(event.text)) errors.push(`${file}:${line}: ${method} event ${JSON.stringify(event.text)} is absent from ${method === 'emit' ? 'inbound' : 'outbound'} gateway snapshot`);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return errors;
}

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? sourceFiles(p) : /\.(?:ts|tsx|js|jsx|mjs)$/.test(e.name) ? [p] : [];
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const contract = loadEventContract();
  const dirs = ['app', 'components', 'lib', 'test', 'e2e'];
  const files = dirs.flatMap((d) => sourceFiles(path.join(root, 'frontend-next', d)));
  const errors = files.flatMap((p) => checkSource(fs.readFileSync(p, 'utf8'), path.relative(root, p), contract));
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  else console.log(`PASS: Socket.IO client/mock calls in ${files.length} Next files match the /realtime snapshot.`);
}
