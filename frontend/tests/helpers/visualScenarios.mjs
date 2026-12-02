import assert from 'node:assert/strict';

const catalogRequest = '**/api/v1/catalog/products?*';

async function openCart(page) {
  await page.getByRole('button', { name: /^Giỏ hàng \(/ }).click();
  return page.getByRole('dialog', { name: 'Giỏ hàng của bạn' });
}

const stateScenarios = [
  {
    name: 'catalog-loading',
    route: '/products',
    loading: true,
    async before(page) {
      // Leave the request pending until the screenshot has captured the loading UI.
      let release;
      const pending = new Promise((resolve) => {
        release = resolve;
      });
      await page.route(catalogRequest, async (route) => {
        await pending;
        await route.fallback();
      });
      return release;
    },
    async interact(page) {
      await page
        .getByRole('status')
        .filter({ hasText: /Đang tải sản phẩm/ })
        .waitFor();
    },
  },
  {
    name: 'catalog-error',
    route: '/products',
    before(_page, fixture) {
      fixture.state.failures.set('/catalog/products', 503);
    },
    async interact(page) {
      await page
        .getByRole('alert')
        .getByRole('button', { name: /Thử lại/ })
        .waitFor();
    },
  },
  {
    name: 'category-menu',
    route: '/about',
    async interact(page, width) {
      const toggle = page.getByRole('button', { name: 'Danh mục sản phẩm', exact: true });
      if (width >= 1024) {
        await page
          .getByRole('navigation', { name: 'Điều hướng chính', exact: true })
          .getByRole('link', { name: 'Sản phẩm', exact: true })
          .hover();
      } else {
        await toggle.focus();
        await page.keyboard.press('Enter');
      }
      await page.getByRole('navigation', { name: 'Danh mục phân cấp', exact: true }).waitFor();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    },
  },
  {
    name: 'cart-empty',
    route: '/products/1',
    before(_page, fixture) {
      fixture.state.quantity = 0;
    },
    async interact(page) {
      const cart = await openCart(page);
      await cart.getByText('Giỏ hàng đang trống', { exact: true }).waitFor();
    },
  },
  {
    name: 'cart-disabled-focus',
    route: '/products/1',
    async interact(page) {
      const cart = await openCart(page);
      const decrement = cart.getByRole('button', { name: 'Giảm số lượng' });
      await decrement.waitFor();
      assert.ok(await decrement.isDisabled());
      await page.keyboard.press('Tab');
      assert.ok(await cart.evaluate((dialog) => dialog.contains(document.activeElement)));
    },
  },
  {
    name: 'checkout-validation',
    route: '/checkout',
    async interact(page) {
      await page.getByLabel('Số điện thoại người nhận *').fill('bad');
      await page.getByRole('button', { name: /Kiểm tra & báo giá/ }).click();
      const phone = page.locator('#checkout-phone[aria-invalid="true"]');
      await phone.waitFor();
      await phone.evaluate((field) =>
        field.scrollIntoView({ block: 'center', behavior: 'instant' }),
      );
    },
  },
  {
    name: 'checkout-confirmation',
    route: '/checkout',
    async interact(page) {
      await page.getByLabel('Địa chỉ đã lưu').selectOption('2');
      await page.getByRole('button', { name: /Kiểm tra & báo giá/ }).click();
      await page.getByRole('button', { name: /^Đặt hàng COD/ }).click();
      await page.getByRole('dialog', { name: 'Xác nhận đặt hàng', exact: true }).waitFor();
    },
  },
  {
    name: 'admin-login',
    route: '/admin/login',
    async interact(page) {
      await page.getByRole('heading', { name: /Đăng nhập/ }).waitFor();
    },
  },
  {
    name: 'admin-voucher-edit',
    route: '/admin/vouchers',
    async interact(page) {
      await page.getByRole('button', { name: 'Xem / Sửa', exact: true }).click();
      const discount = page
        .getByRole('dialog')
        .getByRole('combobox', { name: 'Loại giảm', exact: true });
      await discount.waitFor();
      assert.ok(await discount.isDisabled());
    },
  },
];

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

export const visualWidths = [375, 768, 1440];

export function getVisualScenarios({ states = false, routes = defaultRoutes } = {}) {
  if (states) return stateScenarios;
  assert.ok(Array.isArray(routes) && routes.length, 'Select at least one visual route');
  assert.equal(new Set(routes).size, routes.length, 'Visual routes must be unique');
  for (const route of routes) {
    assert.ok(defaultRoutes.includes(route), `Unknown visual route: ${route}`);
  }
  return routes.map((route) => ({
    route,
    name: route === '/' ? 'home' : route.slice(1).replaceAll('/', '-'),
  }));
}
