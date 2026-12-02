// Test-only Socket.IO gateway mock. The frozen snapshot provides event names,
// inbound MessageBody types and outbound *method argument* signatures. It
// does not provide complete wire schemas for `unknown`; this mock validates
// only what the contract actually states and never invents unknown fields.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { Server } from 'socket.io';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export function loadGatewayContract() {
  const contract = JSON.parse(fs.readFileSync(path.join(root, 'docs/migration/contracts/backend-routes.snapshot.json'), 'utf8'));
  const gateway = contract.socketGateways.find((entry) => entry.namespace === '/realtime');
  if (!gateway) throw new Error('Missing /realtime gateway snapshot');
  return gateway;
}

function parseParams(signature) {
  const ast = ts.createSourceFile('contract.ts', `function f(${signature}) {}`, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  if (ast.parseDiagnostics.length || !ast.statements[0] || !ts.isFunctionDeclaration(ast.statements[0])) throw new Error('Invalid snapshot signature');
  return ast.statements[0].parameters;
}
function matches(type, value) {
  if (!type) throw new Error('Snapshot type missing');
  switch (type.kind) {
    case ts.SyntaxKind.UnknownKeyword: return true;
    case ts.SyntaxKind.StringKeyword: return typeof value === 'string';
    case ts.SyntaxKind.NumberKeyword: return typeof value === 'number' && Number.isFinite(value);
    case ts.SyntaxKind.BooleanKeyword: return typeof value === 'boolean';
    case ts.SyntaxKind.TypeLiteral:
      return typeof value === 'object' && value !== null && !Array.isArray(value) && type.members.every((member) => {
        if (!ts.isPropertySignature(member) || !member.name || !ts.isIdentifier(member.name)) throw new Error('Unsupported snapshot object member');
        const entry = value[member.name.text];
        return entry === undefined && member.questionToken ? true : matches(member.type, entry);
      });
    case ts.SyntaxKind.TypeReference:
      if (type.typeName.getText() === 'Record' && type.typeArguments?.length === 2 && type.typeArguments[0].kind === ts.SyntaxKind.StringKeyword) {
        return typeof value === 'object' && value !== null && !Array.isArray(value) && Object.values(value).every((v) => matches(type.typeArguments[1], v));
      }
      break;
  }
  throw new Error(`Unsupported snapshot type: ${type.getText()}`);
}
function validateArgs(signature, args) {
  const params = parseParams(signature);
  if (args.length > params.length) return false;
  return params.every((param, i) => args[i] === undefined && param.questionToken ? true : matches(param.type, args[i]));
}

export function createContractSocketMock(httpServer, gateway = loadGatewayContract()) {
  const io = new Server(httpServer);
  const namespace = io.of(gateway.namespace);
  const outbound = new Map(gateway.outboundEvents.map((e) => [e.handler, e]));
  const inbound = gateway.inboundEvents;
  if (new Set(inbound.map((e) => e.event)).size !== inbound.length || outbound.size !== gateway.outboundEvents.length) throw new Error('Duplicate snapshot event/handler');
  namespace.on('connection', (client) => {
    for (const event of inbound) {
      client.on(event.event, (payload, callback) => {
        const reply = typeof callback === 'function' ? callback : typeof payload === 'function' ? payload : () => {};
        if (event.payloadType && !validateArgs(`body: ${event.payloadType}`, [payload])) return reply({ ok: false, error: 'invalid payload' });
        switch (event.handler) {
          case 'handleMatchJoin':
            if (!payload?.matchId) return reply({ ok: false });
            client.join(`match:${payload.matchId}`);
            return reply({ ok: true, matchId: payload.matchId });
          case 'handleMatchLeave':
            if (payload?.matchId) client.leave(`match:${payload.matchId}`);
            return reply({ ok: true });
          case 'handleNewsletterJoin': return reply({ ok: false }); // mock only models anonymous sockets
          case 'handleNewsletterLeave': client.leave('newsletter'); return reply({ ok: true });
          default: return reply({ ok: false, error: 'unsupported snapshot handler' });
        }
      });
    }
  });
  return {
    inboundEvents: inbound.map((e) => e.event),
    outboundEvents: gateway.outboundEvents.map((e) => e.event),
    publish(handler, ...args) {
      const event = outbound.get(handler);
      if (!event) throw new Error('Handler absent from snapshot');
      if (!validateArgs(event.payloadSignature, args)) throw new Error('Invalid arguments for snapshot signature');
      // These gateway transformations/rooms are behavior, not wire-schema
      // claims; backend source determines them, snapshot supplies event names.
      switch (handler) {
        case 'emitNewsletterCampaign': namespace.to('newsletter').emit(event.event, args[0]); break;
        case 'emitSettingsChanged': namespace.emit(event.event, { scope: args[0], settings: args[1] }); break;
        case 'emitNotificationNew': namespace.to(`user:${args[0]}`).emit(event.event, args[1]); break;
        case 'emitMatchScore': namespace.to(`match:${args[0]}`).emit(event.event, { id: args[0], ...args[1] }); break;
        case 'emitMatchEvent': case 'emitLiveComment': case 'emitMatchStatus': case 'emitMatchClock':
          namespace.to(`match:${args[0]}`).emit(event.event, args[1]); break;
        default: throw new Error('Unsupported snapshot handler');
      }
    },
    close: () => new Promise((resolve) => io.close(resolve)),
  };
}
