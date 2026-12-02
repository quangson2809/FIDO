import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { verifyReplacementRoutes } from './helpers/uiReplacementRoutes.mjs';

const replacement = process.argv.includes('--replacement');
const replacementDirectory = path.resolve('.browser-evidence/ui-replacement');
if (replacement) {
  await mkdir(replacementDirectory, { recursive: true });
  let button = await readFile('tests/fixtures/shadcn/button.tsx.txt', 'utf8');
  button = button
    .replace('import { cva, type VariantProps }', 'import { type VariantProps }')
    .replace('from "cn"', 'from "../../src/shared/utils/cn"')
    .replace('from "radix-ui"', 'from "@radix-ui/react-slot"')
    .replace('Slot.Root', 'Slot');
  const variantsStart = button.indexOf('const buttonVariants =');
  const componentStart = button.indexOf('function Button(');
  button =
    button.slice(0, variantsStart) +
    'import { buttonVariants } from "../../src/shared/ui/controlVariants"\n\n' +
    button.slice(componentStart);
  button = button.replace('export { Button, buttonVariants }', 'export { Button }');
  let select = await readFile('tests/fixtures/shadcn/native-select.tsx.txt', 'utf8');
  select = select
    .replace('from "cn"', 'from "../../src/shared/utils/cn"')
    // Preserve FIDO's native select geometry, arrow and numeric size prop.
    .replace('  size = "default",', '  size,\n  variant,')
    .replace(
      'Omit<React.ComponentProps<"select">, "size"> & { size?: "sm" | "default" }',
      'React.ComponentProps<"select"> & VariantProps<typeof fieldVariants>',
    )
    .replace(
      'className="group/native-select relative w-fit has-[select:disabled]:opacity-50"',
      'style={{ display: "contents" }}',
    )
    .replace('        data-size={size}', '        size={size}')
    .replace(
      /className=\{cn\([\s\S]*?className\n        \)\}/,
      'className={cn(fieldVariants({ variant }), className)}',
    )
    .replace(
      '        data-slot="native-select-icon"',
      '        data-slot="native-select-icon" style={{ display: "none" }}',
    );
  select =
    'import type { VariantProps } from "class-variance-authority"\n' +
    'import { fieldVariants } from "../../src/shared/ui/controlVariants"\n' +
    select;
  await writeFile(path.join(replacementDirectory, 'button.tsx'), button);
  await writeFile(path.join(replacementDirectory, 'native-select.tsx'), select);
}

const createUiServer = (replacePrimitives) =>
  createServer({
    cacheDir: replacePrimitives
      ? 'node_modules/.vite-ui-replacement'
      : 'node_modules/.vite-ui-production',
    server: { port: 0, strictPort: true },
    plugins: [
      {
        name: 'ui-contract-page',
        enforce: 'pre',
        async resolveId(source, importer) {
          if (!replacePrimitives || !/(?:^|\/)(button|native-select)(?:\.tsx)?$/.test(source))
            return;
          const resolved = await this.resolve(source, importer, { skipSelf: true });
          for (const name of ['button', 'native-select']) {
            if (resolved?.id === path.resolve('src/shared/ui', name + '.tsx'))
              return path.join(replacementDirectory, name + '.tsx');
          }
        },
        configureServer(server) {
          server.middlewares.use('/__ui-contract', async (_request, response) => {
            response.setHeader('Content-Type', 'text/html');
            response.end(
              await server.transformIndexHtml(
                '/__ui-contract',
                '<!doctype html><html lang="vi"><body><div id="root"></div><script type="module">import {createElement} from "react";import {createRoot} from "react-dom/client";import {ContractForm} from "/tests/ui-contract.tsx";createRoot(document.getElementById("root")).render(createElement("main",null,createElement(ContractForm,{theme:"admin"}),createElement(ContractForm,{theme:"storefront"})));</script></body></html>',
              ),
            );
          });
        },
      },
    ],
  });
const server = await createUiServer(replacement);
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(new URL('/__ui-contract', url).href);
  for (const theme of ['admin', 'storefront']) {
    const region = page.getByRole('region', { name: theme, exact: true });
    await region.getByLabel('Tên', { exact: true }).fill('FIDO');
    await region.getByLabel('Lựa chọn', { exact: true }).selectOption('two');
    await region.getByRole('checkbox').check();
    const submit = region.getByRole('button', { name: 'Gửi', exact: true });
    const select = region.getByLabel('Lựa chọn', { exact: true });
    assert.equal(await submit.getAttribute('data-size'), replacement ? 'default' : null);
    assert.equal(
      (await select.locator('..').getAttribute('data-slot')) === 'native-select-wrapper',
      replacement,
    );
    await submit.press('Enter');
    await region.getByLabel('Kết quả').filter({ hasText: 'FIDO/two/true' }).waitFor();
    assert.equal(
      await region.getByRole('button', { name: 'Vô hiệu hóa', exact: true }).isDisabled(),
      true,
    );
    assert.equal(
      await region.getByRole('link', { name: 'Liên kết', exact: true }).getAttribute('href'),
      '#destination',
    );
    const focusName = region.getByRole('button', { name: 'Focus tên', exact: true });
    assert.equal(await focusName.getAttribute('data-variant'), 'outline');
    await focusName.click();
    await region.getByLabel('Tên', { exact: true }).evaluate((element) => {
      if (element !== document.activeElement)
        throw new Error('forwarded Input ref must focus the native element');
    });
    const trigger = region.getByRole('button', {
      name: 'Mở hộp thoại',
      exact: true,
    });
    await trigger.click();
    const dialog = page.getByRole('dialog', {
      name: 'Hộp thoại thử nghiệm',
      exact: true,
    });
    await dialog.waitFor();
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden');
    await dialog.getByRole('button', { name: 'Đóng', exact: true }).focus();
    await page.keyboard.press('Tab');
    await dialog.getByLabel('Trong hộp thoại').evaluate((element) => {
      if (element !== document.activeElement) throw new Error('Tab must wrap inside the dialog');
    });
    await dialog.getByRole('button', { name: 'Đánh dấu bận', exact: true }).click();
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(), true, 'busy dialog must reject Escape');
    await dialog.getByRole('button', { name: 'Hết bận', exact: true }).click();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await trigger.evaluate((element) => {
      if (element !== document.activeElement) throw new Error('Dialog must restore trigger focus');
    });
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');
  }
  assert.deepEqual(errors, []);
  if (replacement) {
    const productionServer = await createUiServer(false);
    try {
      await productionServer.listen();
      await verifyReplacementRoutes(
        browser,
        replacementDirectory,
        productionServer.resolvedUrls.local[0],
        url,
      );
    } finally {
      await productionServer.close();
    }
  }
  console.log(
    `UI contract PASS (${replacement ? 'actual shadcn Button/NativeSelect source with UI-only FIDO adaptation' : 'production primitives'}): fields/select/checkbox, implicit submit, disabled, Slot link, ref, dialog focus/Tab/Escape/busy/scroll in both themes.`,
  );
} finally {
  await browser.close();
  await server.close();
}
