#!/usr/bin/env node
/**
 * F5-1 — Backend API & Socket.IO Contract Extractor + Snapshot Checker.
 *
 * Uses the TypeScript Compiler AST API to statically snapshot:
 *  1. All NestJS HTTP routes (method, full normalized path, auth guards,
 *     @Public / @RequirePermissions / @RequireAnyPermission, request DTOs/params,
 *     response/return types & Swagger response decorators, MOBILE-CRITICAL flag).
 *  2. All Request/Response DTO class field definitions under backend/src (**\/*.dto.ts).
 *  3. All Socket.IO @WebSocketGateway namespaces, inbound @SubscribeMessage events,
 *     and outbound emitted events, with MOBILE-CRITICAL flags.
 *  4. Static asset mount prefixes (e.g. /api/v1/uploads/files/).
 *
 * Usage:
 *   node scripts/contracts/extract-backend-routes.mjs --check
 *   node scripts/contracts/extract-backend-routes.mjs --update --confirm-mobile-impact
 *   node scripts/contracts/extract-backend-routes.mjs --print
 *
 * Options:
 *   --backend-dir=<dir>     Override backend/src path (useful for temp-copy tests)
 *   --snapshot=<file>       Override snapshot JSON file
 *   --mobile-impact=<file>  Override 06-MOBILE-IMPACT-AND-FOLLOWUP.md ledger file
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const DEFAULT_BACKEND_DIR = path.join(REPO_ROOT, 'backend', 'src');
const DEFAULT_SNAPSHOT_PATH = path.join(
  REPO_ROOT,
  'docs',
  'migration',
  'contracts',
  'backend-routes.snapshot.json',
);
const DEFAULT_MOBILE_IMPACT_PATH = path.join(
  REPO_ROOT,
  'docs',
  'migration',
  '06-MOBILE-IMPACT-AND-FOLLOWUP.md',
);

const HTTP_METHOD_DECORATORS = new Set([
  'Get',
  'Post',
  'Put',
  'Patch',
  'Delete',
  'Options',
  'Head',
  'All',
]);

/**
 * Frozen MOBILE-CRITICAL API route prefixes verified directly against `mobile/`
 * source code and `docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md` (§1).
 */
const MOBILE_CRITICAL_ROUTE_PREFIXES = [
  '/api/v1/auth',
  '/api/v1/news',
  '/api/v1/news-categories',
  '/api/v1/matches',
  '/api/v1/live',
  '/api/v1/statistics',
  '/api/v1/clubs',
  '/api/v1/players',
  '/api/v1/competitions',
  '/api/v1/seasons',
  '/api/v1/rounds',
  '/api/v1/gallery',
  '/api/v1/upload',
  '/api/v1/uploads',
  '/api/v1/cms',
  '/api/v1/sponsors',
  '/api/v1/trophies',
  '/api/v1/club-timeline',
  '/api/v1/hall-of-fame',
  '/api/v1/museum',
  '/api/v1/membership',
  '/api/v1/ticketing',
  '/api/v1/payments',
  '/api/v1/search',
  '/api/v1/settings/public',
  '/api/v1/settings/module-flags',
  '/api/v1/settings/private',
  '/api/v1/contact',
  '/api/v1/newsletter',
  '/api/v1/notifications',
  '/api/v1/public/app-releases',
  '/api/v1/public/showcase',
  '/api/v1/public-analytics',
  '/api/v1/app-releases',
  '/api/v1/loyalty',
  '/api/v1/shop',
  '/api/v1/health',
  '/api/v1/dashboard',
  '/api/v1/audit',
  '/api/v1/rbac',
  '/api/v1/users',
];

/**
 * Socket.IO events actively consumed/emitted by `mobile/src/lib/realtime.ts`
 * and live/notification mobile screens.
 */
const MOBILE_CRITICAL_SOCKET_EVENTS = new Set([
  'match:join',
  'match:leave',
  'match:event',
  'match:comment',
  'match:status',
  'match:score',
  'match:clock',
  'notification:new',
]);

function walkTsFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walkTsFiles(full, results);
    } else if (
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.spec.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.d.ts')
    ) {
      results.push(full);
    }
  }
  return results.sort();
}

function getDecorators(node) {
  if (typeof ts.getDecorators === 'function') {
    return ts.getDecorators(node) ?? [];
  }
  return node.decorators ?? [];
}

function getDecoratorInfo(decorator, sf) {
  const expr = decorator.expression;
  if (ts.isCallExpression(expr)) {
    const name = expr.expression.getText(sf);
    return { name, args: Array.from(expr.arguments) };
  }
  return { name: expr.getText(sf), args: [] };
}

function extractStringLiteral(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  return null;
}

function extractStringOrArrayArg(node) {
  if (!node) return [''];
  const single = extractStringLiteral(node);
  if (single !== null) return [single];
  if (ts.isArrayLiteralExpression(node)) {
    const vals = node.elements
      .map((el) => extractStringLiteral(el))
      .filter((v) => v !== null);
    return vals.length > 0 ? vals : [''];
  }
  if (ts.isObjectLiteralExpression(node)) {
    for (const prop of node.properties) {
      if (
        ts.isPropertyAssignment(prop) &&
        prop.name.getText() === 'path'
      ) {
        return extractStringOrArrayArg(prop.initializer);
      }
    }
  }
  return [''];
}

function normalizePath(...segments) {
  const joined = segments
    .filter((s) => typeof s === 'string' && s.length > 0)
    .map((s) => s.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean)
    .join('/');
  return '/' + joined;
}

function normalizeTypeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function isMobileCriticalRoute(fullPath) {
  for (const prefix of MOBILE_CRITICAL_ROUTE_PREFIXES) {
    if (fullPath === prefix || fullPath.startsWith(`${prefix}/`)) {
      return { mobileCritical: true, reason: `matches frozen mobile prefix ${prefix}` };
    }
  }
  return { mobileCritical: false, reason: null };
}

function extractMainMetadata(backendDir) {
  const mainFile = path.join(backendDir, 'main.ts');
  let globalPrefix = 'api/v1';
  const staticAssets = [];

  if (!fs.existsSync(mainFile)) {
    return { globalPrefix, staticAssets };
  }

  const content = fs.readFileSync(mainFile, 'utf8');
  const sf = ts.createSourceFile(mainFile, content, ts.ScriptTarget.Latest, true);

  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const propName = node.expression.name.text;
      if (propName === 'setGlobalPrefix' && node.arguments.length >= 1) {
        const val = extractStringLiteral(node.arguments[0]);
        if (val !== null) globalPrefix = val;
      }
      if (propName === 'useStaticAssets' && node.arguments.length >= 2) {
        const opts = node.arguments[1];
        if (ts.isObjectLiteralExpression(opts)) {
          for (const prop of opts.properties) {
            if (ts.isPropertyAssignment(prop) && prop.name.getText(sf) === 'prefix') {
              const prefixVal = extractStringLiteral(prop.initializer);
              if (prefixVal) {
                staticAssets.push({
                  prefix: prefixVal,
                  mobileCritical: prefixVal.includes('/uploads/files'),
                });
              }
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  staticAssets.sort((a, b) => a.prefix.localeCompare(b.prefix));
  return { globalPrefix, staticAssets };
}

function extractGuardsAndPerms(decorators, sf) {
  let isPublic = false;
  const guards = [];
  const requirePermissions = [];
  const requireAnyPermission = [];
  const swaggerResponses = [];
  let throttle = null;

  for (const dec of decorators) {
    const info = getDecoratorInfo(dec, sf);
    if (info.name === 'Public') {
      isPublic = true;
    } else if (info.name === 'UseGuards') {
      for (const arg of info.args) {
        guards.push(normalizeTypeText(arg.getText(sf)));
      }
    } else if (info.name === 'RequirePermissions') {
      for (const arg of info.args) {
        const lit = extractStringLiteral(arg);
        requirePermissions.push(lit ?? normalizeTypeText(arg.getText(sf)));
      }
    } else if (info.name === 'RequireAnyPermission') {
      for (const arg of info.args) {
        const lit = extractStringLiteral(arg);
        requireAnyPermission.push(lit ?? normalizeTypeText(arg.getText(sf)));
      }
    } else if (info.name === 'Throttle') {
      throttle = info.args.map((a) => normalizeTypeText(a.getText(sf))).join(', ');
    } else if (
      info.name === 'ApiResponse' ||
      info.name === 'ApiOkResponse' ||
      info.name === 'ApiCreatedResponse' ||
      info.name === 'ApiNoContentResponse'
    ) {
      swaggerResponses.push(
        `${info.name}(${info.args.map((a) => normalizeTypeText(a.getText(sf))).join(', ')})`,
      );
    }
  }

  return {
    isPublic,
    guards,
    requirePermissions,
    requireAnyPermission,
    swaggerResponses,
    throttle,
  };
}

function extractControllers(sf, relFile, globalPrefix) {
  const routes = [];

  for (const stmt of sf.statements) {
    if (!ts.isClassDeclaration(stmt)) continue;
    const classDecs = getDecorators(stmt);
    const controllerDec = classDecs.find((d) => getDecoratorInfo(d, sf).name === 'Controller');
    if (!controllerDec) continue;

    const controllerInfo = getDecoratorInfo(controllerDec, sf);
    const controllerPaths = extractStringOrArrayArg(controllerInfo.args[0]);
    const classMeta = extractGuardsAndPerms(classDecs, sf);
    const className = stmt.name?.text ?? 'AnonymousController';

    for (const member of stmt.members) {
      if (!ts.isMethodDeclaration(member)) continue;
      const methodDecs = getDecorators(member);
      const httpDecs = methodDecs.filter((d) =>
        HTTP_METHOD_DECORATORS.has(getDecoratorInfo(d, sf).name),
      );
      if (httpDecs.length === 0) continue;

      const methodName = member.name.getText(sf);
      const methodMeta = extractGuardsAndPerms(methodDecs, sf);

      // Extract request DTOs and params from method parameters
      let bodyDto = null;
      let queryDto = null;
      const params = [];

      for (const param of member.parameters) {
        const pDecs = getDecorators(param);
        const typeText = param.type ? normalizeTypeText(param.type.getText(sf)) : 'unknown';

        for (const pDec of pDecs) {
          const pInfo = getDecoratorInfo(pDec, sf);
          if (pInfo.name === 'Body') {
            const key = extractStringLiteral(pInfo.args[0]);
            bodyDto = key ? `${key}: ${typeText}` : typeText;
          } else if (pInfo.name === 'Query') {
            const key = extractStringLiteral(pInfo.args[0]);
            if (key) {
              queryDto = queryDto ? `${queryDto}, ${key}: ${typeText}` : `${key}: ${typeText}`;
            } else {
              queryDto = typeText;
            }
          } else if (pInfo.name === 'Param') {
            const key = extractStringLiteral(pInfo.args[0]) ?? param.name.getText(sf);
            params.push({ name: key, type: typeText });
          }
        }
      }

      const returnType = member.type ? normalizeTypeText(member.type.getText(sf)) : null;

      const isPublic = classMeta.isPublic || methodMeta.isPublic;
      const guards = [...new Set([...classMeta.guards, ...methodMeta.guards])];
      if (!isPublic && !guards.includes('JwtAuthGuard')) {
        // Global APP_GUARD in AppModule enforces JwtAuthGuard unless @Public()
        guards.unshift('JwtAuthGuard(global)');
      }
      const requirePermissions = [
        ...new Set([...classMeta.requirePermissions, ...methodMeta.requirePermissions]),
      ].sort();
      const requireAnyPermission = [
        ...new Set([...classMeta.requireAnyPermission, ...methodMeta.requireAnyPermission]),
      ].sort();
      const swaggerResponses = [
        ...classMeta.swaggerResponses,
        ...methodMeta.swaggerResponses,
      ].sort();

      for (const httpDec of httpDecs) {
        const httpInfo = getDecoratorInfo(httpDec, sf);
        const method = httpInfo.name.toUpperCase();
        const methodPaths = extractStringOrArrayArg(httpInfo.args[0]);

        for (const cPath of controllerPaths) {
          for (const mPath of methodPaths) {
            const fullPath = normalizePath(globalPrefix, cPath, mPath);
            const mobileTag = isMobileCriticalRoute(fullPath);

            routes.push({
              method,
              path: fullPath,
              controller: className,
              handler: methodName,
              file: relFile,
              mobileCritical: mobileTag.mobileCritical,
              auth: {
                access: isPublic ? 'public' : 'authenticated',
                guards,
                requirePermissions,
                requireAnyPermission,
              },
              request: {
                bodyDto,
                queryDto,
                params,
              },
              response: {
                returnType,
                swaggerResponses,
              },
            });
          }
        }
      }
    }
  }

  return routes;
}

function extractDtoClasses(sf, relFile) {
  if (!relFile.endsWith('.dto.ts')) return [];
  const dtos = [];

  for (const stmt of sf.statements) {
    if (!ts.isClassDeclaration(stmt) || !stmt.name) continue;
    const fields = [];
    for (const member of stmt.members) {
      if (!ts.isPropertyDeclaration(member)) continue;
      const name = member.name.getText(sf);
      const optional = Boolean(member.questionToken);
      const type = member.type ? normalizeTypeText(member.type.getText(sf)) : 'inferred';
      const decorators = getDecorators(member)
        .map((d) => getDecoratorInfo(d, sf).name)
        .sort();
      fields.push({ name, optional, type, decorators });
    }
    fields.sort((a, b) => a.name.localeCompare(b.name));
    dtos.push({
      name: stmt.name.text,
      file: relFile,
      fields,
    });
  }

  return dtos;
}

function extractSocketGateways(sf, relFile) {
  const gateways = [];

  for (const stmt of sf.statements) {
    if (!ts.isClassDeclaration(stmt)) continue;
    const classDecs = getDecorators(stmt);
    const gwDec = classDecs.find((d) => getDecoratorInfo(d, sf).name === 'WebSocketGateway');
    if (!gwDec) continue;

    const gwInfo = getDecoratorInfo(gwDec, sf);
    let namespace = '/';
    let pathExpr = '/socket.io';

    for (const arg of gwInfo.args) {
      if (ts.isObjectLiteralExpression(arg)) {
        for (const prop of arg.properties) {
          if (!ts.isPropertyAssignment(prop)) continue;
          const propName = prop.name.getText(sf);
          if (propName === 'namespace') {
            namespace = extractStringLiteral(prop.initializer) ?? normalizeTypeText(prop.initializer.getText(sf));
          } else if (propName === 'path') {
            pathExpr = extractStringLiteral(prop.initializer) ?? normalizeTypeText(prop.initializer.getText(sf));
          }
        }
      }
    }

    const inboundEvents = [];
    const outboundEvents = [];

    for (const member of stmt.members) {
      if (!ts.isMethodDeclaration(member)) continue;
      const methodName = member.name.getText(sf);
      const mDecs = getDecorators(member);

      // Inbound @SubscribeMessage('<event>')
      for (const d of mDecs) {
        const dInfo = getDecoratorInfo(d, sf);
        if (dInfo.name === 'SubscribeMessage') {
          const eventName = extractStringLiteral(dInfo.args[0]) ?? normalizeTypeText(dInfo.args[0]?.getText(sf) ?? '');
          let payloadType = null;
          for (const param of member.parameters) {
            const hasMsgBody = getDecorators(param).some(
              (pd) => getDecoratorInfo(pd, sf).name === 'MessageBody',
            );
            if (hasMsgBody && param.type) {
              payloadType = normalizeTypeText(param.type.getText(sf));
            }
          }
          inboundEvents.push({
            event: eventName,
            handler: methodName,
            payloadType,
            mobileCritical: MOBILE_CRITICAL_SOCKET_EVENTS.has(eventName),
          });
        }
      }

      // Outbound server.emit / server.to(...).emit / this.emitRoom(..., '<event>', ...)
      if (member.body) {
        const paramsSummary = member.parameters
          .map((p) => `${p.name.getText(sf)}: ${p.type ? normalizeTypeText(p.type.getText(sf)) : 'unknown'}`)
          .join(', ');

        const visitBody = (node) => {
          if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
            const callName = node.expression.name.text;
            if (callName === 'emit' && node.arguments.length >= 1) {
              const evName = extractStringLiteral(node.arguments[0]);
              if (evName) {
                outboundEvents.push({
                  event: evName,
                  handler: methodName,
                  payloadSignature: paramsSummary || null,
                  mobileCritical: MOBILE_CRITICAL_SOCKET_EVENTS.has(evName),
                });
              }
            } else if (callName === 'emitRoom' && node.arguments.length >= 2) {
              const evName = extractStringLiteral(node.arguments[1]);
              if (evName) {
                outboundEvents.push({
                  event: evName,
                  handler: methodName,
                  payloadSignature: paramsSummary || null,
                  mobileCritical: MOBILE_CRITICAL_SOCKET_EVENTS.has(evName),
                });
              }
            }
          }
          ts.forEachChild(node, visitBody);
        };
        visitBody(member.body);
      }
    }

    inboundEvents.sort((a, b) => a.event.localeCompare(b.event));
    outboundEvents.sort((a, b) => a.event.localeCompare(b.event));

    gateways.push({
      className: stmt.name?.text ?? 'AnonymousGateway',
      file: relFile,
      namespace,
      pathExpr,
      mobileCritical: namespace === '/realtime',
      inboundEvents,
      outboundEvents,
    });
  }

  return gateways;
}

export function extractBackendContract({ backendDir = DEFAULT_BACKEND_DIR } = {}) {
  const { globalPrefix, staticAssets } = extractMainMetadata(backendDir);
  const files = walkTsFiles(backendDir);

  const routes = [];
  const dtos = [];
  const socketGateways = [];

  for (const absFile of files) {
    const relFile = path.relative(backendDir, absFile).replaceAll(path.sep, '/');
    const content = fs.readFileSync(absFile, 'utf8');
    const sf = ts.createSourceFile(absFile, content, ts.ScriptTarget.Latest, true);

    routes.push(...extractControllers(sf, relFile, globalPrefix));
    dtos.push(...extractDtoClasses(sf, relFile));
    socketGateways.push(...extractSocketGateways(sf, relFile));
  }

  routes.sort((a, b) =>
    `${a.path} ${a.method} ${a.controller}.${a.handler}`.localeCompare(
      `${b.path} ${b.method} ${b.controller}.${b.handler}`,
    ),
  );
  dtos.sort((a, b) => `${a.name} ${a.file}`.localeCompare(`${b.name} ${b.file}`));
  socketGateways.sort((a, b) => a.namespace.localeCompare(b.namespace));

  const publicRoutes = routes.filter((r) => r.auth.access === 'public').length;
  const mobileCriticalRoutes = routes.filter((r) => r.mobileCritical).length;
  const socketEventCount = socketGateways.reduce(
    (sum, g) => sum + g.inboundEvents.length + g.outboundEvents.length,
    0,
  );
  const mobileCriticalSocketEvents = socketGateways.reduce(
    (sum, g) =>
      sum +
      g.inboundEvents.filter((e) => e.mobileCritical).length +
      g.outboundEvents.filter((e) => e.mobileCritical).length,
    0,
  );

  return {
    schemaVersion: 1,
    globalPrefix,
    summary: {
      totalRoutes: routes.length,
      publicRoutes,
      protectedRoutes: routes.length - publicRoutes,
      mobileCriticalRoutes,
      totalDtos: dtos.length,
      totalSocketGateways: socketGateways.length,
      totalSocketEvents: socketEventCount,
      mobileCriticalSocketEvents,
    },
    staticAssets,
    routes,
    dtos,
    socketGateways,
  };
}

export function serializeContract(contract) {
  return JSON.stringify(contract, null, 2) + '\n';
}

export function computeContractSha256(contract) {
  return crypto.createHash('sha256').update(serializeContract(contract), 'utf8').digest('hex');
}

export function diffContracts(expected, actual) {
  const issues = [];

  if (expected.globalPrefix !== actual.globalPrefix) {
    issues.push({
      severity: 'MOBILE-CRITICAL',
      category: 'globalPrefix',
      message: `Global prefix changed: "${expected.globalPrefix}" -> "${actual.globalPrefix}"`,
    });
  }

  // Static assets diff
  const expAssets = JSON.stringify(expected.staticAssets ?? []);
  const actAssets = JSON.stringify(actual.staticAssets ?? []);
  if (expAssets !== actAssets) {
    issues.push({
      severity: 'MOBILE-CRITICAL',
      category: 'staticAssets',
      message: `Static assets changed: ${expAssets} -> ${actAssets}`,
    });
  }

  // Routes diff keyed by METHOD + PATH
  const routeKey = (r) => `${r.method} ${r.path}`;
  const expRoutes = new Map((expected.routes ?? []).map((r) => [routeKey(r), r]));
  const actRoutes = new Map((actual.routes ?? []).map((r) => [routeKey(r), r]));

  for (const [key, exp] of expRoutes) {
    const act = actRoutes.get(key);
    if (!act) {
      issues.push({
        severity: exp.mobileCritical ? 'MOBILE-CRITICAL' : 'BREAKING',
        category: 'route-removed',
        message: `Removed route: ${key} (${exp.controller}.${exp.handler})`,
      });
      continue;
    }
    if (JSON.stringify(exp) !== JSON.stringify(act)) {
      const diffs = [];
      if (JSON.stringify(exp.auth) !== JSON.stringify(act.auth)) {
        diffs.push(`auth: ${JSON.stringify(exp.auth)} -> ${JSON.stringify(act.auth)}`);
      }
      if (JSON.stringify(exp.request) !== JSON.stringify(act.request)) {
        diffs.push(`request: ${JSON.stringify(exp.request)} -> ${JSON.stringify(act.request)}`);
      }
      if (JSON.stringify(exp.response) !== JSON.stringify(act.response)) {
        diffs.push(`response: ${JSON.stringify(exp.response)} -> ${JSON.stringify(act.response)}`);
      }
      if (exp.controller !== act.controller || exp.handler !== act.handler || exp.file !== act.file) {
        diffs.push(`handler: ${exp.controller}.${exp.handler} -> ${act.controller}.${act.handler}`);
      }
      issues.push({
        severity: exp.mobileCritical || act.mobileCritical ? 'MOBILE-CRITICAL' : 'CHANGED',
        category: 'route-changed',
        message: `Modified route: ${key} [${diffs.join('; ')}]`,
      });
    }
  }

  for (const [key, act] of actRoutes) {
    if (!expRoutes.has(key)) {
      issues.push({
        severity: act.mobileCritical ? 'MOBILE-CRITICAL' : 'ADDED',
        category: 'route-added',
        message: `Added route: ${key} (${act.controller}.${act.handler})`,
      });
    }
  }

  // DTO diff keyed by name + file
  const dtoKey = (d) => `${d.name} (${d.file})`;
  const expDtos = new Map((expected.dtos ?? []).map((d) => [dtoKey(d), d]));
  const actDtos = new Map((actual.dtos ?? []).map((d) => [dtoKey(d), d]));

  for (const [key, exp] of expDtos) {
    const act = actDtos.get(key);
    if (!act) {
      issues.push({
        severity: 'BREAKING',
        category: 'dto-removed',
        message: `Removed DTO: ${key}`,
      });
    } else if (JSON.stringify(exp) !== JSON.stringify(act)) {
      issues.push({
        severity: 'CHANGED',
        category: 'dto-changed',
        message: `Modified DTO schema: ${key}`,
      });
    }
  }
  for (const [key] of actDtos) {
    if (!expDtos.has(key)) {
      issues.push({
        severity: 'ADDED',
        category: 'dto-added',
        message: `Added DTO: ${key}`,
      });
    }
  }

  // Socket.IO gateways diff
  const expGw = JSON.stringify(expected.socketGateways ?? []);
  const actGw = JSON.stringify(actual.socketGateways ?? []);
  if (expGw !== actGw) {
    issues.push({
      severity: 'MOBILE-CRITICAL',
      category: 'socket-gateway-changed',
      message: 'Socket.IO gateway namespaces or events changed compared to frozen snapshot.',
    });
  }

  return issues;
}

export function verifyMobileImpactLedger(markdownContent, expectedSha256) {
  const markerRegex = /CONTRACT-SNAPSHOT-SHA256:\s*`?([a-f0-9]{64})`?/g;
  const matches = [...markdownContent.matchAll(markerRegex)].map((m) => m[1]);
  if (matches.length === 0) {
    return {
      ok: false,
      reason:
        'Missing CONTRACT-SNAPSHOT-SHA256 entry in docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md.',
    };
  }
  const latest = matches[matches.length - 1];
  if (latest !== expectedSha256) {
    return {
      ok: false,
      reason: `Mobile impact ledger mismatch: 06-MOBILE-IMPACT-AND-FOLLOWUP.md records ${latest}, but snapshot SHA-256 is ${expectedSha256}. Document the mobile impact in 06-MOBILE-IMPACT-AND-FOLLOWUP.md first.`,
    };
  }
  return { ok: true, recordedSha256: latest };
}

function parseCliArgs(argv) {
  const opts = {
    mode: 'check',
    backendDir: DEFAULT_BACKEND_DIR,
    snapshotPath: DEFAULT_SNAPSHOT_PATH,
    mobileImpactPath: DEFAULT_MOBILE_IMPACT_PATH,
    confirmMobileImpact: false,
    skipLedger: false,
  };

  for (const arg of argv) {
    if (arg === '--check') opts.mode = 'check';
    else if (arg === '--update') opts.mode = 'update';
    else if (arg === '--print') opts.mode = 'print';
    else if (arg === '--confirm-mobile-impact') opts.confirmMobileImpact = true;
    else if (arg === '--skip-ledger') opts.skipLedger = true;
    else if (arg.startsWith('--backend-dir=')) opts.backendDir = path.resolve(arg.slice('--backend-dir='.length));
    else if (arg.startsWith('--snapshot=')) opts.snapshotPath = path.resolve(arg.slice('--snapshot='.length));
    else if (arg.startsWith('--mobile-impact=')) opts.mobileImpactPath = path.resolve(arg.slice('--mobile-impact='.length));
  }

  return opts;
}

function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));
  const actual = extractBackendContract({ backendDir: opts.backendDir });
  const actualSha = computeContractSha256(actual);

  if (opts.mode === 'print') {
    console.log(JSON.stringify({ ...actual.summary, sha256: actualSha }, null, 2));
    return;
  }

  if (opts.mode === 'update') {
    if (!opts.confirmMobileImpact) {
      console.error(
        'REFUSED: Manual snapshot update requires --confirm-mobile-impact AND an explicit changelog entry in docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md.',
      );
      process.exit(1);
    }
    fs.mkdirSync(path.dirname(opts.snapshotPath), { recursive: true });
    fs.writeFileSync(opts.snapshotPath, serializeContract(actual), 'utf8');
    console.log(`Updated API contract snapshot: ${path.relative(REPO_ROOT, opts.snapshotPath)}`);
    console.log(`Summary: ${JSON.stringify(actual.summary)}`);
    console.log(`CONTRACT-SNAPSHOT-SHA256: ${actualSha}`);
    console.log(
      'REQUIRED NEXT STEP: Add a changelog entry with the above CONTRACT-SNAPSHOT-SHA256 in docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md before running --check.',
    );
    return;
  }

  // --check mode
  if (!fs.existsSync(opts.snapshotPath)) {
    console.error(`FAIL: API contract snapshot not found at ${opts.snapshotPath}`);
    process.exit(1);
  }

  const expected = JSON.parse(fs.readFileSync(opts.snapshotPath, 'utf8'));
  const expectedSha = computeContractSha256(expected);
  const issues = diffContracts(expected, actual);

  if (issues.length > 0) {
    console.error(`FAIL: Backend API contract drift detected (${issues.length} difference(s)):`);
    for (const issue of issues) {
      console.error(`  [${issue.severity}] (${issue.category}) ${issue.message}`);
    }
    console.error(
      '\nIf this backend contract change is intentional, record its mobile impact in docs/migration/06-MOBILE-IMPACT-AND-FOLLOWUP.md and run:\n  npm run update:api-contracts -- --confirm-mobile-impact',
    );
    process.exit(1);
  }

  if (!opts.skipLedger) {
    if (!fs.existsSync(opts.mobileImpactPath)) {
      console.error(`FAIL: Mobile impact ledger missing at ${opts.mobileImpactPath}`);
      process.exit(1);
    }
    const ledgerMd = fs.readFileSync(opts.mobileImpactPath, 'utf8');
    const ledgerCheck = verifyMobileImpactLedger(ledgerMd, expectedSha);
    if (!ledgerCheck.ok) {
      console.error(`FAIL: ${ledgerCheck.reason}`);
      process.exit(1);
    }
  }

  console.log(
    `PASS: Backend API & Socket.IO contract matches frozen snapshot (${actual.summary.totalRoutes} routes, ${actual.summary.mobileCriticalRoutes} MOBILE-CRITICAL, ${actual.summary.totalDtos} DTOs, ${actual.summary.totalSocketEvents} Socket.IO events, sha256=${actualSha.slice(0, 12)}...).`,
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  runCli();
}
