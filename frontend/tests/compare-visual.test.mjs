import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { visualWidths } from './helpers/visualScenarios.mjs';

const compare = fileURLToPath(new URL('./compare-visual.mjs', import.meta.url));
const homeCaptures = visualWidths.map((width) => ({
  name: `home-${width}`,
  route: '/',
  width,
  overflow: false,
}));

async function setup(t, { baseline = homeCaptures, candidate = homeCaptures } = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), 'fido-visual-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const baselinePath = path.join(directory, 'baseline');
  const candidatePath = path.join(directory, 'candidate');
  for (const [target, records] of [
    [baselinePath, baseline],
    [candidatePath, candidate],
  ]) {
    await mkdir(target);
    await writeFile(
      path.join(target, 'manifest.json'),
      JSON.stringify({ records, browser: 'test', date: 'test', fonts: ['test.ttf'] }),
    );
    for (const { name, width } of records) {
      await writeFile(
        path.join(target, `${name}.json`),
        JSON.stringify({ width, scrollWidth: width, controls: [{ tag: 'H1' }] }),
      );
      await writeFile(
        path.join(target, `${name}.png`),
        PNG.sync.write(new PNG({ width, height: 1 })),
      );
    }
  }

  return {
    candidatePath,
    run(...args) {
      const { status, stderr, stdout, error } = spawnSync(
        process.execPath,
        [compare, baselinePath, candidatePath, ...args],
        { encoding: 'utf8' },
      );
      assert.ifError(error);
      return { status, stderr, stdout };
    },
  };
}

test('compares all expected viewports in an explicit subset', async (t) => {
  const { run } = await setup(t);
  const { status, stdout, stderr } = run('--routes', '/', '--exact');
  assert.equal(status, 0, stderr);
  assert.equal(JSON.parse(stdout).exact, homeCaptures.length);
});

test('rejects two equally incomplete manifests in full mode', async (t) => {
  const { run } = await setup(t);
  const { status, stderr } = run();
  assert.equal(status, 1);
  assert.match(stderr, /Baseline: missing captures: products-375/);
});

const invalidCoverage = [
  { name: 'empty manifest', records: [], error: /Candidate: no captures/ },
  { name: 'missing viewport', records: homeCaptures.slice(1), error: /missing captures: home-375/ },
  {
    name: 'duplicate entry',
    records: [...homeCaptures, homeCaptures[0]],
    error: /duplicate capture home-375/,
  },
  {
    name: 'wrong route',
    records: [{ ...homeCaptures[0], route: '/checkout' }, ...homeCaptures.slice(1)],
    error: /wrong route/,
  },
  {
    name: 'wrong viewport',
    records: [{ ...homeCaptures[0], width: 768 }, ...homeCaptures.slice(1)],
    error: /wrong viewport/,
  },
  {
    name: 'overflow',
    records: [{ ...homeCaptures[0], overflow: true }, ...homeCaptures.slice(1)],
    error: /overflow in home-375/,
  },
];
for (const { name, records, error } of invalidCoverage) {
  test(`rejects ${name} in an explicit subset`, async (t) => {
    const { run } = await setup(t, { candidate: records });
    const { status, stderr } = run('--routes', '/');
    assert.equal(status, 1);
    assert.match(stderr, error);
  });
}

test('rejects a missing screenshot', async (t) => {
  const { candidatePath, run } = await setup(t);
  await rm(path.join(candidatePath, 'home-375.png'));
  const { status, stderr } = run('--routes', '/');
  assert.equal(status, 1);
  assert.match(stderr, /ENOENT.*home-375\.png/);
});

test('rejects a corrupt screenshot', async (t) => {
  const { candidatePath, run } = await setup(t);
  await writeFile(path.join(candidatePath, 'home-375.png'), 'not a PNG');
  const { status, stderr } = run('--routes', '/');
  assert.equal(status, 1);
  assert.match(stderr, /Invalid screenshot .*home-375\.png/);
});

test('rejects a change in screenshot dimensions', async (t) => {
  const { candidatePath, run } = await setup(t);
  const png = new PNG({ width: 375, height: 2 });
  await writeFile(path.join(candidatePath, 'home-375.png'), PNG.sync.write(png));
  const { status, stderr } = run('--routes', '/');
  assert.equal(status, 1);
  assert.match(stderr, /Geometry\/style changed/);
});

test('rejects changed measured styles even when pixels match', async (t) => {
  const { candidatePath, run } = await setup(t);
  await writeFile(
    path.join(candidatePath, 'home-375.json'),
    JSON.stringify({ width: 375, scrollWidth: 375, controls: [{ tag: 'H1', color: 'red' }] }),
  );
  const { status, stderr } = run('--routes', '/');
  assert.equal(status, 1);
  assert.match(stderr, /Geometry\/style changed/);
});

test('rejects changed pixels when exact mode is required', async (t) => {
  const { candidatePath, run } = await setup(t);
  const png = new PNG({ width: 375, height: 1 });
  png.data.fill(255, 0, 4);
  png.data[1] = 0;
  await writeFile(path.join(candidatePath, 'home-375.png'), PNG.sync.write(png));
  const { status, stderr } = run('--routes', '/', '--exact');
  assert.equal(status, 1);
  assert.match(stderr, /Pixel differences/);
});
