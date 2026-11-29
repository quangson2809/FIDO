import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.resolve('src');
const config = ts.readConfigFile(path.resolve('tsconfig.app.json'), ts.sys.readFile);
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
const walk = (directory) =>
  fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? walk(path.join(directory, entry.name))
        : [path.join(directory, entry.name)],
    );
const files = walk(root).filter((file) => /\.tsx?$/.test(file));
const relative = (file) => path.relative(root, file).replaceAll('\\', '/');
const feature = (file) => /^features\/([^/]+)\//.exec(file)?.[1];
const publicFeatureFiles = new Set([
  'features/auth/api/profileApi.ts',
  'features/auth/api/runtimeContract.ts',
  'features/auth/model/adminAccessPolicy.ts',
  'features/auth/session/useAuthSession.ts',
  'features/auth/types.ts',
  'features/cart/hooks/useCart.ts',
  'features/cart/types.ts',
  'features/catalog/api/catalogApi.ts',
  'features/catalog/components/storefront/ProductSummaryCard.tsx',
  'features/catalog/model/categoryTree.ts',
  'features/catalog/types.ts',
  'features/inventory/api/goodsReceiptApi.ts',
  'features/inventory/components/ActiveSupplierPicker.tsx',
  'features/inventory/hooks/useActiveSuppliers.ts',
  'features/orders/api/adminOrderApi.ts',
  'features/orders/api/orderApi.ts',
  'features/orders/model/orderLabels.ts',
  'features/orders/types.ts',
  'features/report/components/ReportTabs.tsx',
  'features/report/model/reportFilters.ts',
]);
const violations = [];
const graph = new Map();
const crossFeature = new Set();
for (const legacy of ['screens', 'components', 'routes', 'services', 'types', 'constants']) {
  if (fs.existsSync(path.join(root, legacy))) violations.push(`Remove obsolete src/${legacy}`);
}
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const owner = relative(file);
  const edges = [];
  const inspect = (specifier) => {
    const resolved = ts.resolveModuleName(specifier, file, options, ts.sys).resolvedModule;
    const target = resolved && path.resolve(resolved.resolvedFileName);
    const local = target?.startsWith(root + path.sep) ? relative(target) : null;
    if (
      (specifier.startsWith('.') || specifier.startsWith('@/')) &&
      !target &&
      !specifier.endsWith('.css')
    )
      violations.push(`${owner}: unresolved ${specifier}`);
    if (local) edges.push(local);
    const reject = (condition, reason) => {
      if (condition) violations.push(`${owner} → ${local || specifier}: ${reason}`);
    };
    reject(
      owner.startsWith('shared/') && local && /^(app|features)\//.test(local),
      'shared cannot depend on app/features',
    );
    reject(
      owner.startsWith('features/') && local?.startsWith('app/'),
      'feature cannot depend on app',
    );
    reject(
      owner.startsWith('shared/ui/') && local && !/^shared\/(ui|utils)\//.test(local),
      'primitive depends only on UI/helpers',
    );
    reject(
      owner.startsWith('shared/ui/') && /^(react-router|axios)/.test(specifier),
      'primitive has routing/transport knowledge',
    );
    reject(
      owner.startsWith('shared/components/') && local?.endsWith('/apiClient.ts'),
      'composite cannot own transport',
    );
    reject(
      owner.includes('/model/') &&
        (/^(react|axios)/.test(specifier) ||
          (local && /\/(api|hooks|components|pages|context|session)\//.test(local))),
      'model must stay pure',
    );
    reject(
      owner.startsWith('features/') &&
        owner.includes('/api/') &&
        (/^(react|axios)/.test(specifier) ||
          (local && /\/(hooks|components|pages|context|session)\//.test(local))),
      'API cannot depend on UI/orchestration',
    );
    reject(
      owner.includes('/hooks/') && local && /features\/[^/]+\/(components|pages)\//.test(local),
      'hook cannot import render layer',
    );
    if (local && feature(owner) && feature(local) && feature(owner) !== feature(local)) {
      crossFeature.add(local);
      reject(
        !publicFeatureFiles.has(local),
        'cross-feature import must use an explicit public file',
      );
    }
  };
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      inspect(node.moduleSpecifier.text);
    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    )
      inspect(node.argument.literal.text);
    if (ts.isCallExpression(node)) {
      if (
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        ts.isStringLiteral(node.arguments[0])
      )
        inspect(node.arguments[0].text);
      if (
        ts.isPropertyAccessExpression(node.expression) &&
        ['apiClient', 'axios'].includes(node.expression.expression.getText(ast)) &&
        !owner.startsWith('shared/api/') &&
        !/^features\/[^/]+\/api\//.test(owner)
      )
        violations.push(`${owner}: HTTP calls belong in feature API`);
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  graph.set(owner, [...new Set(edges)]);
}
const visited = new Set();
const active = [];
function visit(file) {
  if (active.includes(file)) {
    violations.push(`Import cycle: ${[...active.slice(active.indexOf(file)), file].join(' → ')}`);
    return;
  }
  if (visited.has(file)) return;
  active.push(file);
  for (const dependency of graph.get(file) || []) visit(dependency);
  active.pop();
  visited.add(file);
}
for (const file of graph.keys()) visit(file);
assert.ok(
  [...crossFeature].every((file) => publicFeatureFiles.has(file)),
  'Unknown cross-feature interface',
);
assert.deepEqual(violations, [], violations.join('\n'));
console.log(
  `Dependency boundaries PASS: ${files.length} source files, relative/alias/type/dynamic imports, pure models, API/UI layers and cycles.`,
);
