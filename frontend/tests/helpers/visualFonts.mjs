import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function loadVisualFonts() {
  const directory = process.env.VISUAL_FONTS || '.browser-evidence/visual-fonts';
  await mkdir(directory, { recursive: true });
  const manifest = JSON.parse(
    await readFile(new URL('../fixtures/fonts.json', import.meta.url), 'utf8'),
  );
  return Object.fromEntries(
    await Promise.all(
      Object.entries(manifest).map(async ([name, source]) => {
        const file = path.join(directory, name);
        let data;
        try {
          data = await readFile(file);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          const response = await fetch(source.url);
          assert.ok(response.ok, `Cannot download visual font ${name}: HTTP ${response.status}`);
          data = Buffer.from(await response.arrayBuffer());
          assert.equal(
            createHash('sha256').update(data).digest('hex'),
            source.sha256,
            `Font changed upstream: ${name}`,
          );
          await writeFile(file, data);
        }
        assert.equal(
          createHash('sha256').update(data).digest('hex'),
          source.sha256,
          `Use the recorded font for ${name}`,
        );
        return [name, data];
      }),
    ),
  );
}
