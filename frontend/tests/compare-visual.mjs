import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const [baselinePath, candidatePath] = process.argv.slice(2);
assert.ok(baselinePath && candidatePath, 'Usage: node tests/compare-visual.mjs BASELINE CANDIDATE');
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const baseline = await readJson(path.join(baselinePath, 'manifest.json'));
const candidate = await readJson(path.join(candidatePath, 'manifest.json'));
assert.equal(candidate.browser, baseline.browser, 'Use the same browser for visual comparison');
assert.deepEqual(candidate.fonts, baseline.fonts, 'Use the same fonts');
assert.equal(candidate.date, baseline.date, 'Use the same browser time');
const results = [];
for (const record of candidate.records) {
  assert.ok(
    baseline.records.some((item) => item.name === record.name),
    `Missing baseline: ${record.name}`,
  );
  const before = await readJson(path.join(baselinePath, `${record.name}.json`));
  const after = await readJson(path.join(candidatePath, `${record.name}.json`));
  const geometryEqual = JSON.stringify(before) === JSON.stringify(after);
  const beforeImage = PNG.sync.read(await readFile(path.join(baselinePath, `${record.name}.png`)));
  const afterImage = PNG.sync.read(await readFile(path.join(candidatePath, `${record.name}.png`)));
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
await writeFile(path.join(candidatePath, 'comparison.json'), JSON.stringify(results, null, 2));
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
if (changed.length)
  console.log(
    'Pixel differences require image review; this report does not approve them automatically.',
  );
