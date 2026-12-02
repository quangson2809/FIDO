import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { adminVisualFixture } from './adminVisualFixture.mjs';
import { storefrontFixture } from './storefrontFixture.mjs';
import { visualWidths } from './visualScenarios.mjs';

async function measureControl(control) {
  return control.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      box: [x, y, width, height],
      appearance: style.appearance,
      background: style.backgroundColor,
      border: style.border,
      radius: style.borderRadius,
      color: style.color,
      font: style.font,
      padding: style.padding,
    };
  });
}

const routes = [
  {
    path: '/admin/catalog/categories',
    fixture: adminVisualFixture,
    fieldLabel: 'Danh mục cha',
    actionLabel: 'Tạo mới',
    busyLabel: 'Đang xử lý...',
    requestPath: '/admin/categories',
    expectedValue: '1',
    expectedPayload: { name: 'Danh mục thử', parent_category_id: 1 },
    async prepare(page) {
      await page.getByLabel('Tên *', { exact: true }).fill('Danh mục thử');
    },
    async respond(route) {
      await route.fulfill({
        status: 201,
        json: {
          data: {
            category_id: 2,
            ...this.expectedPayload,
            slug: 'danh-muc-thu',
            status: 'ACTIVE',
          },
        },
      });
    },
    async verify(page) {
      await page.getByText('Đã cập nhật danh mục và thương hiệu.', { exact: true }).waitFor();
      assert.equal(await page.getByLabel('Tên *', { exact: true }).inputValue(), '');
    },
  },
  {
    path: '/checkout',
    fixture: storefrontFixture,
    fieldLabel: 'Địa chỉ đã lưu',
    actionLabel: 'Kiểm tra & báo giá',
    busyLabel: 'Đang kiểm tra...',
    requestPath: '/checkout/quote',
    expectedValue: '2',
    expectedPayload: {
      recipient_name: 'Test Customer',
      recipient_phone: '0900000000',
      province: 'Nghệ An',
      district: 'Vinh',
      ward: 'Hà Huy Tập',
      address_line: '15 Nguyễn Trãi',
      voucher_code: null,
    },
    respond: (route, fixture) => fixture.handler(route),
    async verify(page) {
      await page.getByRole('button', { name: /^Đặt hàng COD/ }).waitFor();
    },
  },
];

async function verifyRoute(browser, origin, scenario, width, replacement) {
  const page = await browser.newPage({
    viewport: { width, height: 1000 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const fixture = scenario.fixture();
  const resume = Promise.withResolvers();
  const payloads = [];
  try {
    await page.addInitScript(() => sessionStorage.setItem('fido.accessToken', 'fixture'));
    await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
    await page.route('**/api/v1/**', (route) => fixture.handler(route));
    await page.route(`**/api/v1${scenario.requestPath}`, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      payloads.push(route.request().postDataJSON());
      await resume.promise;
      await scenario.respond(route, fixture);
    });
    await page.goto(new URL(scenario.path, origin).href);
    const field = page.getByRole('combobox', { name: scenario.fieldLabel, exact: true });
    const action = page.getByRole('button', { name: scenario.actionLabel, exact: true });
    await field.waitFor();
    await action.waitFor();
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);

    assert.equal(await action.getAttribute('data-size'), replacement ? 'default' : null);
    assert.equal(
      (await field.locator('..').getAttribute('data-slot')) === 'native-select-wrapper',
      replacement,
    );
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(await field.isEnabled(), true);
    assert.equal(await action.isEnabled(), true);
    const layout = { select: await measureControl(field), button: await measureControl(action) };

    await scenario.prepare?.(page);
    await field.press('End');
    await field.press('Tab');
    assert.equal(await field.inputValue(), scenario.expectedValue);
    await action.press('Enter');
    const busy = page.getByRole('button', { name: scenario.busyLabel, exact: true });
    await busy.waitFor();
    assert.equal(await busy.isDisabled(), true);
    resume.resolve();
    await scenario.verify(page);
    assert.deepEqual(payloads, [scenario.expectedPayload]);
    assert.deepEqual(errors, []);
    return { layout, payloads };
  } finally {
    resume.resolve();
    await page.close();
  }
}

export async function verifyReplacementRoutes(browser, evidence, productionUrl, replacementUrl) {
  const results = [];
  for (const scenario of routes) {
    for (const width of visualWidths) {
      const production = await verifyRoute(browser, productionUrl, scenario, width, false);
      const replacement = await verifyRoute(browser, replacementUrl, scenario, width, true);
      assert.deepEqual(
        replacement,
        production,
        `Replacement parity at ${scenario.path} ${width}px`,
      );
      results.push({ route: scenario.path, width, ...replacement });
    }
  }
  await writeFile(path.join(evidence, 'route-contracts.json'), JSON.stringify(results, null, 2));
  console.log('Replacement route contracts PASS (Admin catalog and checkout, three widths).');
}
