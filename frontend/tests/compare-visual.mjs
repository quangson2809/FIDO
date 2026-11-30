import assert from 'node:assert/strict';
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { getVisualScenarios, visualWidths } from './helpers/visualScenarios.mjs';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { states: { type: 'boolean' }, routes: { type: 'string' }, exact: { type: 'boolean' } },
});
assert.equal(
  positionals.length,
  2,
  'Usage: node tests/compare-visual.mjs BASELINE CANDIDATE [--states | --routes /,/checkout] [--exact]',
);
assert.ok(!(values.states && values.routes !== undefined), 'Select either --states or --routes');
const [baselinePath, candidatePath] = positionals;
assert.notEqual(
  path.resolve(baselinePath),
  path.resolve(candidatePath),
  'Use separate capture directories',
);

const coverage = ({ states, routes } = {}) =>
  getVisualScenarios({ states, routes }).flatMap(({ name, route }) =>
    visualWidths.map((width) => ({
      name: `${name}-${width}`,
      route,
      width,
    })),
  );
const expected = coverage({ states: values.states, routes: values.routes?.split(',') });
const allowedBaseline = values.routes === undefined ? expected : coverage();
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

function verifyCoverage(manifest, label, allowed) {
  assert.ok(Array.isArray(manifest.records) && manifest.records.length, `${label}: no captures`);
  const allowedByName = new Map(allowed.map((record) => [record.name, record]));
  const seen = new Set();
  for (const record of manifest.records) {
    const target = allowedByName.get(record.name);
    assert.ok(target, `${label}: unexpected capture ${record.name}`);
    assert.ok(!seen.has(record.name), `${label}: duplicate capture ${record.name}`);
    assert.equal(record.route, target.route, `${label}: wrong route for ${record.name}`);
    assert.equal(record.width, target.width, `${label}: wrong viewport for ${record.name}`);
    assert.equal(record.overflow, false, `${label}: overflow in ${record.name}`);
    seen.add(record.name);
  }

  const missing = expected.filter(({ name }) => !seen.has(name)).map(({ name }) => name);
  assert.equal(missing.length, 0, `${label}: missing captures: ${missing.join(', ')}`);
}

async function readMetrics(directory, { name, width }) {
  const metrics = await readJson(path.join(directory, `${name}.json`));
  assert.equal(metrics.width, width, `Wrong measured viewport for ${name}`);
  assert.equal(metrics.scrollWidth, width, `Unexpected document width for ${name}`);
  assert.ok(
    Array.isArray(metrics.controls) && metrics.controls.length,
    `No measured controls for ${name}`,
  );
  return metrics;
}

async function readImage(directory, { name, width }) {
  const file = path.join(directory, `${name}.png`);
  const bytes = await readFile(file);
  let image;
  try {
    image = PNG.sync.read(bytes);
  } catch (error) {
    throw new Error(`Invalid screenshot ${file}`, { cause: error });
  }
  assert.equal(image.width, width, `Wrong screenshot width in ${file}`);
  return image;
}

const comparisonPath = path.join(candidatePath, 'comparison.json');
await rm(comparisonPath, { force: true });
const baseline = await readJson(path.join(baselinePath, 'manifest.json'));
const candidate = await readJson(path.join(candidatePath, 'manifest.json'));
assert.ok(
  baseline.browser && baseline.date && baseline.fonts?.length,
  'Missing capture environment',
);
assert.equal(candidate.browser, baseline.browser, 'Use the same browser for visual comparison');
assert.deepEqual(candidate.fonts, baseline.fonts, 'Use the same fonts');
assert.equal(candidate.date, baseline.date, 'Use the same browser time');
verifyCoverage(baseline, 'Baseline', allowedBaseline);
verifyCoverage(candidate, 'Candidate', expected);

const results = [];
for (const record of expected) {
  const before = await readMetrics(baselinePath, record);
  const after = await readMetrics(candidatePath, record);
  const geometryEqual = JSON.stringify(before) === JSON.stringify(after);
  const beforeImage = await readImage(baselinePath, record);
  const afterImage = await readImage(candidatePath, record);
  const sameSize =
    beforeImage.width === afterImage.width && beforeImage.height === afterImage.height;
  let changedPixels = null;
  if (sameSize) {
    const diff = new PNG({ width: beforeImage.width, height: beforeImage.height });
    changedPixels = pixelmatch(
      beforeImage.data,
      afterImage.data,
      diff.data,
      diff.width,
      diff.height,
      {
        threshold: 0,
        includeAA: true,
      },
    );
    if (changedPixels)
      await writeFile(path.join(candidatePath, `${record.name}.diff.png`), PNG.sync.write(diff));
  }
  results.push({ name: record.name, geometryEqual, sameSize, changedPixels });
}
await writeFile(comparisonPath, JSON.stringify(results, null, 2));
const changed = results.filter(
  (item) => !item.geometryEqual || !item.sameSize || item.changedPixels,
);
console.log(
  JSON.stringify(
    { captures: results.length, exact: results.length - changed.length, changed },
    null,
    2,
  ),
);
assert.ok(
  results.every((item) => item.geometryEqual && item.sameSize),
  'Geometry/style changed: inspect comparison.json',
);
if (values.exact) assert.equal(changed.length, 0, 'Pixel differences: inspect comparison.json');
if (changed.length)
  console.log(
    'Pixel differences require image review; this report does not approve them automatically.',
  );
