import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { storefrontFixture } from './helpers/storefrontFixture.mjs';
import { adminVisualFixture } from './helpers/adminVisualFixture.mjs';
import { loadVisualFonts } from './helpers/visualFonts.mjs';
import { visualScenarios } from './helpers/visualScenarios.mjs';

const phase = process.env.VISUAL_PHASE || 'candidate';

const evidence = process.env.VISUAL_EVIDENCE || '.browser-evidence/frontend-refactor';

const output = path.join(evidence, phase);
await mkdir(output, { recursive: true });

const fontFiles = await loadVisualFonts();

const fontCss = `
@font-face {font-family:'Plus Jakarta Sans';font-style:normal;font-weight:100 900;src:url(https://fonts.gstatic.com/jakarta.ttf)}
@font-face {font-family:'Playfair Display';font-style:normal;font-weight:100 900;src:url(https://fonts.gstatic.com/playfair.ttf)}
@font-face {font-family:'Playfair Display';font-style:italic;font-weight:100 900;src:url(https://fonts.gstatic.com/playfair-italic.ttf)}
@font-face {font-family:'Material Symbols Outlined';font-style:normal;src:url(https://fonts.gstatic.com/symbols.ttf)}
.material-symbols-outlined {font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;font-feature-settings:'liga';-webkit-font-smoothing:antialiased}
`;

const defaultRoutes = [
  '/',
  '/products',
  '/categories/1',
  '/products/1',
  '/about',
  '/policies',
  '/login',
  '/account',
  '/account-recovery',
  '/orders',
  '/orders/1',
  '/checkout',
  '/checkout/success/1',
  '/admin/dashboard',
  '/admin/products',
  '/admin/products/new',
  '/admin/products/1',
  '/admin/catalog/categories',
  '/admin/catalog/brands',
  '/admin/catalog/attributes',
  '/admin/orders',
  '/admin/orders/1',
  '/admin/inventory',
  '/admin/inventory/history',
  '/admin/goods-receipts',
  '/admin/suppliers',
  '/admin/customers',
  '/admin/customers/1',
  '/admin/staff',
  '/admin/roles',
  '/admin/audit',
  '/admin/reports',
  '/admin/content',
  '/admin/vouchers',
];

const routes = process.env.VISUAL_ROUTES ? JSON.parse(process.env.VISUAL_ROUTES) : defaultRoutes;
const scenarios = process.argv.includes('--states')
  ? visualScenarios
  : routes.map((route) => ({
      route,
      name: route === '/' ? 'home' : route.slice(1).replaceAll('/', '-'),
    }));

const server = await createServer({
  root: process.env.VISUAL_APP_ROOT,
  server: { port: 5199, strictPort: true },
});
await server.listen();

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const records = [];
try {
  for (const width of [375, 768, 1440]) {
    for (const scenario of scenarios) {
      const routePath = scenario.route;
      const page = await browser.newPage({
        viewport: { width, height: 1000 },
        reducedMotion: 'reduce',
      });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.clock.setFixedTime(new Date('2026-11-29T03:00:00Z'));
      await page.addInitScript(() => sessionStorage.setItem('fido.accessToken', 'fixture'));
      await page.route('https://fonts.googleapis.com/**', (route) =>
        route.fulfill({ contentType: 'text/css', body: fontCss }),
      );
      await page.route('https://fonts.gstatic.com/**', (route) =>
        route.fulfill({
          contentType: 'font/ttf',
          body: fontFiles[new URL(route.request().url()).pathname.slice(1)],
        }),
      );
      const storefront = storefrontFixture();
      const admin = adminVisualFixture();
      await page.route('**/api/v1/**', async (route) => {
        const url = new URL(route.request().url());
        const apiPath = url.pathname.replace('/api/v1', '');
        if (apiPath.startsWith('/admin/reports/operations')) {
          if (apiPath.endsWith('/operations'))
            return route.fulfill({
              json: {
                data: {
                  from: url.searchParams.get('from'),
                  to: url.searchParams.get('to'),
                  average_order_value: 230000,
                  placed_orders: 3,
                  status_rates_bps: {
                    CANCELLED: 3333,
                    DELIVERY_FAILED: 0,
                    RETURNED: 0,
                  },
                  slow_moving_from: '2026-11-20',
                  slow_moving_to: '2026-11-29',
                  slow_moving_products: 0,
                },
              },
            });
          return route.fulfill({
            json: {
              data: [],
              meta: { page: 1, page_size: 10, total: 0, total_pages: 0 },
            },
          });
        }
        return routePath.startsWith('/admin') ? admin.handler(route) : storefront.handler(route);
      });
      const release = await scenario.before?.(page, storefront);
      await page.goto(`http://localhost:5199${routePath}`, { waitUntil: 'domcontentloaded' });
      await page.locator('#root h1').first().waitFor({ state: 'visible' });
      if (!scenario.loading) {
        await page.waitForLoadState('networkidle');
        await page.waitForFunction(
          () =>
            ![...document.querySelectorAll('[role="status"]')].some(
              (element) =>
                element.getClientRects().length &&
                /Đang tải|Đang kiểm tra/.test(element.textContent || ''),
            ),
        );
        if (routePath === '/admin/dashboard' || routePath === '/admin/reports') {
          await page
            .getByRole('heading', { name: 'Doanh số theo kỳ hoàn tất', exact: true })
            .waitFor();
        }
      }
      await scenario.interact?.(page, width);

      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.deepEqual(errors, [], `application errors at ${routePath}, ${width}`);
      assert.equal(
        new URL(page.url()).pathname,
        routePath,
        'capture the requested page rather than a redirect fallback',
      );
      const name = `${scenario.name}-${width}`;
      const measure = async () =>
        page.evaluate(() => {
          const selectors = [
            'h1',
            'h2',
            'button',
            'input',
            'select',
            'textarea',
            'table',
            'dialog[open]',
          ];
          const controls = [...document.querySelectorAll(selectors.join(','))]
            .filter(
              (element) =>
                element.getClientRects().length &&
                getComputedStyle(element).visibility !== 'hidden',
            )
            .map((element) => {
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              return {
                tag: element.tagName,
                text: element.textContent?.trim().slice(0, 90),
                label: element.getAttribute('aria-label'),
                disabled: element.disabled ?? false,
                box: [rect.x, rect.y, rect.width, rect.height].map(
                  (value) => Math.round(value * 100) / 100,
                ),
                color: style.color,
                background: style.backgroundColor,
                border: style.border,
                radius: style.borderRadius,
                font: style.font,
                padding: style.padding,
              };
            });
          return {
            width: innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            controls,
          };
        });
      const metrics = await measure();
      await page.screenshot({
        path: path.join(output, `${name}.png`),
        fullPage: !scenario.interact,
        animations: 'disabled',
      });
      assert.deepEqual(await measure(), metrics, `Layout changed while capturing ${name}`);
      await writeFile(path.join(output, `${name}.json`), JSON.stringify(metrics, null, 2));
      records.push({
        route: routePath,
        width,
        name,
        overflow: metrics.scrollWidth > width,
      });
      release?.();
      await page.close();
    }
  }
  let captured = records;
  if (process.env.VISUAL_ROUTES && !process.argv.includes('--states')) {
    let previous = { records: [] };
    try {
      previous = JSON.parse(await readFile(path.join(output, 'manifest.json'), 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    captured = [
      ...previous.records.filter(
        (record) => defaultRoutes.includes(record.route) && !routes.includes(record.route),
      ),
      ...records,
    ];
  }
  await writeFile(
    path.join(output, 'manifest.json'),
    JSON.stringify(
      {
        phase,
        browser: browser.version(),
        date: '2026-11-29T03:00:00Z',
        fonts: Object.keys(fontFiles),
        records: captured,
      },
      null,
      2,
    ),
  );
  console.log(
    `Visual ${phase}: ${records.length} route/viewport captures with actual FIDO fonts, fixed clock, HTTP fixtures and computed geometry.`,
  );
} finally {
  await browser.close();
  await server.close();
}
