import { accessControlApi } from '../src/features/adminAccess/api/accessControlApi';
import { staffAdminApi } from '../src/features/adminAccess/api/staffAdminApi';
import { auditApi } from '../src/features/adminAccess/api/auditApi';
import { adminOrderService } from '../src/features/orders/api/adminService';
import { adminCatalogMetaService } from '../src/features/catalog/api/adminCatalogMetaService';
import assert from 'node:assert/strict';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { authService } from '../src/features/auth/api/service';
import { profileService } from '../src/features/auth/api/profileService';
import { securityService } from '../src/features/auth/api/securityService';
import { cartService } from '../src/features/cart/api/service';
import { catalogService } from '../src/features/catalog/api/service';
import { contentService } from '../src/features/content/api/service';
import { orderService } from '../src/features/orders/api/service';
import { checkoutService } from '../src/features/checkout/api/checkoutApi';
import { voucherService } from '../src/features/promotion/api/service';
import { voucherSubmission } from '../src/features/promotion/model/voucherFormModel';
import type { VoucherInput } from '../src/features/promotion/types';
import { reportService } from '../src/features/report/api/service';
import { apiClient, hasApiAccessToken } from '../src/services/http/apiClient';

const account = {
  id: 900001,
  full_name: 'Quản trị hệ thống',
  phone: '0909000001',
  email: 'superadmin@fido.local',
  status: 'ACTIVE',
  created_at: '2026-09-01T00:00:00',
  updated_at: '2026-09-01T00:00:00',
};

const writeJson = (response: ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
};

let bearerRequestCount = 0;
let malformedLoginResponse = false;
let malformedMeResponse = false;

const requireBearer = (request: IncomingMessage): void => {
  assert.equal(request.headers.authorization, 'Bearer smoke-token');
  bearerRequestCount += 1;
};

let capturedRegistrationBody: unknown;
let capturedLoginBody: unknown;
const passwordRequests: { path: string; body: unknown }[] = [];
let capturedAttributeCreateBody: unknown;
let capturedAttributePatchBody: unknown;
let capturedOptionCreateBody: unknown;
let capturedOptionPatchBody: unknown;
let capturedVoucherBody: unknown;
let capturedQuoteBody: unknown;
let capturedOrderBody: unknown;
let capturedIdempotencyKey: string | undefined;
const voucherPolicy: VoucherInput = {
  code: 'SAVE10K', discount_type: 'FIXED', discount_value: 10000,
  maximum_discount: null, minimum_order_value: 0,
  starts_at: null, ends_at: null, usage_limit: null,
};
const voucherDetail = { ...voucherPolicy, id: 27, usage_count: 0, status: 'DRAFT' as const };
const adminPermission = { id: 17, code: 'CONTENT_READ', name: 'Read content' };
const adminRole = { id: 8, code: 'EDITOR', name: 'Editor', description: null, permissions: [adminPermission] };
const staffDetail = { account, roles: [adminRole], permissions: [adminPermission] };
const contentSummary = { id: 31, slug: 'draft-policy', title: 'Draft', status: 'DRAFT', updated_at: account.updated_at };
const contentDetail = { ...contentSummary, content: 'Saved draft text', updated_by_account_id: account.id };
const adminWrites: { path: string; method: string; body: unknown }[] = [];
const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');

  if (request.method === 'POST' && ['/api/v1/email/send-otp', '/api/v1/auth/email/verify-otp', '/api/v1/auth/password-reset/confirm'].includes(url.pathname)) {
    assert.equal(request.headers.authorization, undefined);
    let raw = '';
    request.on('data', (chunk: Buffer) => { raw += chunk.toString(); });
    request.on('end', () => {
      passwordRequests.push({ path: url.pathname, body: JSON.parse(raw) });
      if (url.pathname.endsWith('/verify-otp')) {
        writeJson(response, 200, { data: { reset_token: 'reset-smoke-token', expires_in: 120 } });
      } else {
        response.writeHead(url.pathname.endsWith('/send-otp') ? 202 : 204);
        response.end();
      }
    });
    return;
  }

  if (url.pathname === '/api/v1/admin/access-control') {
    requireBearer(request); writeJson(response, 200, { data: { roles: [adminRole], permissions: [adminPermission] } }); return;
  }
  if (url.pathname === '/api/v1/admin/permissions' && request.method === 'GET') {
    requireBearer(request); writeJson(response, 200, { data: [adminPermission] }); return;
  }
  if (url.pathname === '/api/v1/admin/staff-accounts' && request.method === 'GET') {
    requireBearer(request); writeJson(response, 200, { data: [staffDetail], meta: { page: 1, page_size: 20, total: 1, total_pages: 1 } }); return;
  }
  if (url.pathname === '/api/v1/admin/staff-accounts/900001' && request.method === 'GET') {
    requireBearer(request); writeJson(response, 200, { data: staffDetail }); return;
  }
  if (url.pathname === '/api/v1/admin/content-pages' && request.method === 'GET') {
    requireBearer(request); writeJson(response, 200, { data: [contentSummary] }); return;
  }
  if (url.pathname === '/api/v1/admin/content-pages/31' && request.method === 'GET') {
    requireBearer(request); writeJson(response, 200, { data: contentDetail }); return;
  }
  if (url.pathname === '/api/v1/admin/audit-logs') {
    requireBearer(request);
    assert.equal(url.searchParams.get('entity_type'), 'CONTENT_PAGE');
    assert.equal(url.searchParams.has('target_type'), false);
    writeJson(response, 200, { data: [{ id: 4, entity_type: 'CONTENT_PAGE', entity_id: '31', before_data: null, after_data: { title: 'Draft' } }] }); return;
  }
  const adminMutationResponses: Record<string, unknown> = {
    '/api/v1/admin/staff-accounts': staffDetail,
    '/api/v1/admin/staff-accounts/900001': staffDetail,
    '/api/v1/admin/roles': adminRole,
    '/api/v1/admin/roles/8': adminRole,
    '/api/v1/admin/permissions': adminPermission,
    '/api/v1/admin/permissions/17': adminPermission,
    '/api/v1/admin/content-pages/31': contentDetail,
    '/api/v1/admin/orders/42/payment-actions': { order_id: 42, order_status: 'COMPLETED', payment: { payment_status: 'PAID' }, allowed_actions: [] },
  };
  if (url.pathname in adminMutationResponses && (request.method === 'POST' || request.method === 'PATCH')) {
    requireBearer(request);
    let raw = '';
    request.on('data', (chunk: Buffer) => { raw += chunk.toString(); });
    request.on('end', () => {
      adminWrites.push({ path: url.pathname, method: request.method!, body: JSON.parse(raw) });
      writeJson(response, 200, { data: adminMutationResponses[url.pathname] });
    }); return;
  }

  if (url.pathname === '/api/v1/admin/catalog/meta' && request.method === 'GET') {
    requireBearer(request);
    writeJson(response, 200, {
      data: {
        attributes: [],
      },
    });
    return;
  }

  if (
    url.pathname.startsWith('/api/v1/admin/catalog/attributes') &&
    (request.method === 'POST' || request.method === 'PATCH')
  ) {
    requireBearer(request);
    let raw = '';
    request.on('data', (chunk: Buffer) => {
      raw += chunk.toString();
    });
    request.on('end', () => {
      const body = JSON.parse(raw) as Record<string, unknown>;
      const attribute = {
        id: 1,
        code: 'MATERIAL',
        name: 'Material',
        is_required: false,
        sort_order: 0,
        options: [],
      };
      const option = {
        id: 1,
        attribute_id: 1,
        value: 'COTTON',
        label: 'Cotton',
        sort_order: 0,
      };
      if (url.pathname === '/api/v1/admin/catalog/attributes' && request.method === 'POST') {
        capturedAttributeCreateBody = body;
        writeJson(response, 201, { data: { ...attribute, ...body } });
      } else if (
        url.pathname === '/api/v1/admin/catalog/attributes/1' &&
        request.method === 'PATCH'
      ) {
        capturedAttributePatchBody = body;
        writeJson(response, 200, { data: { ...attribute, ...body } });
      } else if (
        url.pathname === '/api/v1/admin/catalog/attributes/1/options' &&
        request.method === 'POST'
      ) {
        capturedOptionCreateBody = body;
        writeJson(response, 201, { data: { ...option, ...body } });
      } else if (
        url.pathname === '/api/v1/admin/catalog/attributes/1/options/1' &&
        request.method === 'PATCH'
      ) {
        capturedOptionPatchBody = body;
        writeJson(response, 200, { data: { ...option, ...body } });
      } else {
        writeJson(response, 404, { message: 'Not found' });
      }
    });
    return;
  }
  if (url.pathname === '/api/v1/admin/vouchers' && request.method === 'GET') {
    requireBearer(request);
    assert.equal(url.searchParams.get('search'), 'SAVE');
    assert.equal(url.searchParams.get('page'), '1');
    writeJson(response, 200, {
      data: [voucherDetail],
      meta: { page: 1, page_size: 20, total: 1, total_pages: 1 },
    });
    return;
  }
  if (
    (url.pathname === '/api/v1/admin/vouchers' && request.method === 'POST') ||
    (url.pathname === '/api/v1/admin/vouchers/27' && request.method === 'PATCH')
  ) {
    requireBearer(request);
    let raw = '';
    request.on('data', (chunk: Buffer) => {
      raw += chunk.toString();
    });
    request.on('end', () => {
      capturedVoucherBody = JSON.parse(raw);
      writeJson(response, request.method === 'POST' ? 201 : 200, { data: voucherDetail });
    });
    return;
  }
  if (url.pathname === '/api/v1/checkout/quote' && request.method === 'POST') {
    requireBearer(request);
    let raw = '';
    request.on('data', (chunk: Buffer) => {
      raw += chunk.toString();
    });
    request.on('end', () => {
      capturedQuoteBody = JSON.parse(raw);
      writeJson(response, 200, {
        data: {
          items: [],
          subtotal: 100000,
          discount_amount: 10000,
          shipping_fee: 30000,
          total_amount: 120000,
          voucher: { voucher_id: 27, code: 'SAVE10K' },
        },
      });
    });
    return;
  }
  if (url.pathname === '/api/v1/orders' && request.method === 'POST') {
    requireBearer(request);
    let raw = '';
    request.on('data', (chunk: Buffer) => {
      raw += chunk.toString();
    });
    request.on('end', () => {
      capturedOrderBody = JSON.parse(raw);
      const idempotencyHeader = request.headers['idempotency-key'];
      capturedIdempotencyKey = Array.isArray(idempotencyHeader)
        ? idempotencyHeader[0]
        : idempotencyHeader;
      writeJson(response, 201, {
        data: {
          order_id: 43,
          order_code: 'FIDO-43',
          order_status: 'PENDING',
          payment: {
            payment_status: 'UNPAID',
            amount_due: 120000,
            amount_received: 0,
            amount_refunded: 0,
          },
          subtotal: 100000,
          discount: 10000,
          shipping_fee: 30000,
          total: 120000,
          recipient: { name: 'Test Recipient', phone: '0909000001', email: null, address: '1 Đinh Tiên Hoàng' },
          created_at: '2026-10-29T00:00:00Z',
        },
      });
    });
    return;
  }
  if (request.method === 'POST' && url.pathname === '/api/v1/auth/register') {
    let raw = '';
    request.on('data', (chunk: Buffer) => {
      raw += chunk.toString();
    });
    request.on('end', () => {
      capturedRegistrationBody = JSON.parse(raw);
      writeJson(response, 201, {
        data: {
          access_token: 'register-token',
          token_type: 'Bearer',
          expires_in: 900,
          account,
        },
      });
    });
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/v1/auth/login') {
    assert.equal(
      request.headers.authorization,
      undefined,
      'Public login must not inherit a stale bearer token from the previous session',
    );
    let raw = '';
    request.on('data', (chunk: Buffer) => {
      raw += chunk.toString();
    });
    request.on('end', () => {
      capturedLoginBody = JSON.parse(raw);
      writeJson(response, 200, {
        data: malformedLoginResponse
          ? {
              access_token: 42,
              token_type: 'Bearer',
              expires_in: 900,
              account,
            }
          : {
              access_token: 'smoke-token',
              token_type: 'Bearer',
              expires_in: 900,
              account,
            },
      });
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/me') {
    requireBearer(request);
    writeJson(response, 200, {
      data: {
        account,
        addresses: [],
        roles: [
          {
            id: 1,
            code: 'SUPERADMIN',
            name: 'Superadmin',
            description: null,
            status: 'ACTIVE',
          },
        ],
        permissions: malformedMeResponse
          ? [{ id: 1, code: 42, name: 'Broken permission', description: null }]
          : [],
      },
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/catalog/products') {
    assert.equal(url.searchParams.get('page'), '1');
    assert.equal(url.searchParams.get('page_size'), '8');
    writeJson(response, 200, {
      data: [
        {
          product_id: 960001,
          parent_product_id: null,
          sku: 'SMOKE-001',
          name: 'Smoke Product',
          slug: 'smoke-product',
          thumbnail: 'https://example.com/product.jpg',
          category: {
            category_id: 1,
            parent_category_id: null,
            name: 'Áo',
            slug: 'ao',
            status: 'ACTIVE',
          },
          brand: null,
          selling_price: 199000,
          status: 'ACTIVE',
        },
      ],
      meta: {
        page: 1,
        page_size: 8,
        total: 1,
        total_pages: 1,
      },
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/catalog/meta') {
    writeJson(response, 200, {
      data: {
        categories: [],
        brands: [],
        attributes: [],
      },
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/cart') {
    requireBearer(request);
    writeJson(response, 200, {
      data: {
        cart_id: 1,
        account_id: account.id,
        items: [],
        subtotal: 0,
        created_at: '2026-10-07T00:00:00',
        updated_at: '2026-10-07T00:00:00',
      },
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/me/orders') {
    requireBearer(request);
    assert.equal(url.searchParams.get('page'), '1');
    writeJson(response, 200, {
      data: [],
      meta: {
        page: 1,
        page_size: 10,
        total: 0,
        total_pages: 0,
      },
    });
    return;
  }

  if ((request.method === 'GET' && url.pathname === '/api/v1/me/orders/42') || (request.method === 'POST' && url.pathname === '/api/v1/me/orders/42/cancel')) {
    requireBearer(request);
    writeJson(response, 200, {
      data: {
        order_id: 42,
        order_code: 'FIDO-42',
        order_status: request.method === 'POST' ? 'CANCELLED' : 'PENDING',
        allowed_actions: request.method === 'POST' ? [] : ['CANCEL'],
        recipient: { name: 'Test Recipient', phone: '0909000001', email: null, address: 'Hà Nội' },
        items: [],
        subtotal: 100000,
        discount: 0,
        shipping_fee: 30000,
        total: 130000,
        payment: {
          payment_status: 'UNPAID',
          amount_due: 130000,
          amount_received: 0,
          amount_refunded: 0,
        },
        completed_at: null,
        returned_at: null,
        created_at: '2026-10-07T00:00:00',
        updated_at: '2026-10-07T00:00:00',
      },
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/content-pages/shipping-policy') {
    writeJson(response, 200, {
      data: {
        slug: 'shipping-policy',
        title: 'Chính sách giao hàng',
        content: 'Smoke policy',
        updated_at: '2026-09-01T00:00:00',
      },
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/admin/reports/overview') {
    requireBearer(request);
    writeJson(response, 200, {
      data: {
        from: url.searchParams.get('from'),
        to: url.searchParams.get('to'),
        completed_sales: 100000,
        returned_adjustment: 0,
        net_sales: 100000,
        orders_by_status: {
          PENDING: 0,
          CONFIRMED: 0,
          PREPARING: 0,
          SHIPPING: 0,
          COMPLETED: 1,
          DELIVERY_FAILED: 0,
          CANCELLED: 0,
          RETURNED: 0,
        },
      },
    });
    return;
  }

  if (
    request.method === 'GET' &&
    [
      '/api/v1/admin/reports/sales-trend',
      '/api/v1/admin/reports/orders-trend',
      '/api/v1/admin/reports/product-performance',
    ].includes(url.pathname)
  ) {
    requireBearer(request);
    assert.equal(url.searchParams.get('from'), '2026-10-01');
    assert.equal(url.searchParams.get('to'), '2026-10-07');
    const base = { from: '2026-10-01', to: '2026-10-07' };
    if (url.pathname.endsWith('product-performance')) {
      assert.equal(url.searchParams.get('limit'), '5');
      writeJson(response, 200, {
        data: {
          ...base,
          items: [
            {
              product_id: 1,
              product_name: 'Test',
              thumbnail: null,
              completed_units: 3,
              returned_units: 1,
              net_units: 2,
            },
          ],
        },
      });
    } else {
      assert.equal(url.searchParams.get('granularity'), 'WEEK');
      const point = url.pathname.endsWith('sales-trend')
        ? {
            period_start: '2026-09-28',
            completed_sales: 100,
            returned_adjustment: 30,
            net_sales: 70,
          }
        : {
            period_start: '2026-09-28',
            total_orders: 1,
            orders_by_status: {
              PENDING: 0,
              CONFIRMED: 0,
              PREPARING: 0,
              SHIPPING: 0,
              COMPLETED: 1,
              DELIVERY_FAILED: 0,
              CANCELLED: 0,
              RETURNED: 0,
            },
          };
      writeJson(response, 200, {
        data: { ...base, granularity: 'WEEK', timezone: 'Asia/Ho_Chi_Minh', points: [point] },
      });
    }
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/v1/test-unauthorized') {
    requireBearer(request);
    writeJson(response, 401, {
      status: 401,
      error: 'Unauthorized',
      path: url.pathname,
    });
    return;
  }

  writeJson(response, 404, {
    status: 404,
    error: 'Not Found',
    path: url.pathname,
  });
});

await new Promise<void>((resolve, reject) => {
  server.once('error', reject);
  server.listen(8080, resolve);
});

try {
  const registered = await authService.register(
    '0909000001',
    'Quản trị hệ thống',
    'superadmin@fido.local',
    'Fido@123',
  );
  assert.equal(registered.account.account_id, account.id);
  assert.deepEqual(capturedRegistrationBody, {
    phone: '0909000001',
    full_name: 'Quản trị hệ thống',
    email: 'superadmin@fido.local',
    password: 'Fido@123',
  });
  assert.equal(hasApiAccessToken(), true);

  const login = await authService.login('0909000001', 'Fido@123');
  assert.equal(login.access_token, 'smoke-token');
  assert.deepEqual(capturedLoginBody, {
    phone: '0909000001',
    password: 'Fido@123',
  });

  await securityService.sendOtp(account.email);
  const resetGrant = await securityService.verifyOtp(account.email, '012345');
  assert.deepEqual(resetGrant, { reset_token: 'reset-smoke-token', expires_in: 120 });
  await securityService.reset(resetGrant.reset_token, 'Reset-password-123', 'Reset-password-123');
  assert.deepEqual(passwordRequests, [
    { path: '/api/v1/email/send-otp', body: { email: account.email } },
    { path: '/api/v1/auth/email/verify-otp', body: { email: account.email, otp: '012345' } },
    { path: '/api/v1/auth/password-reset/confirm', body: { reset_token: 'reset-smoke-token', password: 'Reset-password-123', confirm_password: 'Reset-password-123' } },
  ]);

  const optionOnlyMeta = await adminCatalogMetaService.getMeta();
  assert.equal('attribute_types' in optionOnlyMeta, false);
  const attributeInput = {
    code: 'MATERIAL',
    name: 'Material',
    is_required: false,
    sort_order: 0,
  };
  const createdAttribute = await adminCatalogMetaService.createAttribute(attributeInput);
  assert.equal(createdAttribute.id, 1);
  assert.deepEqual(capturedAttributeCreateBody, attributeInput);
  const attributePatch = {
    name: 'Chất liệu',
    is_required: true,
    sort_order: 1,
  };
  await adminCatalogMetaService.updateAttribute(1, attributePatch);
  assert.deepEqual(capturedAttributePatchBody, attributePatch);
  const optionInput = { value: 'COTTON', label: 'Cotton', sort_order: 0 };
  await adminCatalogMetaService.createAttributeOption(1, optionInput);
  assert.deepEqual(capturedOptionCreateBody, optionInput);
  const optionPatch = { label: 'Cotton tự nhiên', sort_order: 1 };
  await adminCatalogMetaService.updateAttributeOption(1, 1, optionPatch);
  assert.deepEqual(capturedOptionPatchBody, optionPatch);
  const listed = await voucherService.list('SAVE', 1);
  assert.equal(listed.data[0]?.code, 'SAVE10K');
  const createdVoucher = await voucherService.create(voucherPolicy);
  assert.equal(createdVoucher.id, 27);
  assert.deepEqual(
    capturedVoucherBody,
    voucherPolicy,
    'Create must preserve the typed voucher policy',
  );
  await voucherService.update(27, { ...voucherSubmission(voucherDetail), status: 'ACTIVE' });
  assert.deepEqual(capturedVoucherBody, { ...voucherPolicy, status: 'ACTIVE' });
  await voucherService.update(27, { ...voucherDetail, status: 'INACTIVE' });
  assert.deepEqual(capturedVoucherBody, { ...voucherPolicy, status: 'INACTIVE' },
    'PATCH sends only canonical fields, never id or usage_count');

  const access = await accessControlApi.getAccessControl();
  assert.equal(access.roles[0].role_id, 8);
  assert.equal(access.roles[0].permissions[0].permission_id, 17);
  assert.equal(access.permissions[0].permission_id, 17);
  assert.equal((await accessControlApi.getPermissions())[0].permission_id, 17);
  assert.equal((await staffAdminApi.getStaff()).data[0].roles[0].role_id, 8);
  assert.equal((await staffAdminApi.getStaffDetail(account.id)).permissions[0].permission_id, 17);
  const staffInput = { full_name: account.full_name, phone: account.phone, email: null, password: 'Test-password-123', role_ids: [8] };
  assert.equal((await staffAdminApi.createStaff(staffInput)).roles[0].role_id, 8);
  assert.deepEqual(adminWrites.at(-1)?.body, staffInput);
  assert.equal((await staffAdminApi.updateStaff(account.id, { role_ids: [8] })).roles[0].role_id, 8);
  assert.equal((await accessControlApi.createRole({ code: 'EDITOR', name: 'Editor', permission_ids: [17] })).role_id, 8);
  assert.equal((await accessControlApi.updateRole(8, { permission_ids: [17] })).permissions[0].permission_id, 17);
  assert.equal((await accessControlApi.createPermission({ code: 'CONTENT_READ', name: 'Read content' })).permission_id, 17);
  assert.equal((await accessControlApi.updatePermission(17, { name: 'Read content' })).permission_id, 17);
  assert.deepEqual(adminWrites.at(-1), { path: '/api/v1/admin/permissions/17', method: 'PATCH', body: { name: 'Read content' } });
  assert.equal((await contentService.getAdminPages())[0].page_id, 31);
  assert.equal((await contentService.getAdminPage(31)).content, 'Saved draft text');
  await contentService.updatePage(31, { title: 'Updated' });
  assert.deepEqual(adminWrites.at(-1)?.body, { title: 'Updated' });
  assert.equal((await auditApi.getAuditLogs({ entity_type: 'CONTENT_PAGE' })).data[0].entity_id, '31');
  const paid = await adminOrderService.paymentAction(42, 'COMPLETE_DELIVERY_AND_COLLECT_COD');
  assert.equal(paid.order_status, 'COMPLETED');
  assert.equal(paid.payment.payment_status, 'PAID');
  assert.deepEqual(adminWrites.at(-1)?.body, { action: 'COMPLETE_DELIVERY_AND_COLLECT_COD' });

  const checkoutRequest = {
    recipient_name: 'Quản trị hệ thống',
    recipient_phone: '0909000001',
    province: 'Hà Nội',
    district: 'Hoàn Kiếm',
    ward: 'Hàng Trống',
    address_line: '1 Đinh Tiên Hoàng',
    voucher_code: 'SAVE10K',
  };
  const quotedVoucher = await checkoutService.quote(checkoutRequest);
  assert.deepEqual(capturedQuoteBody, checkoutRequest);
  assert.equal(quotedVoucher.discount_amount, 10000);
  assert.equal(quotedVoucher.total_amount, 120000);
  assert.equal(quotedVoucher.voucher?.code, 'SAVE10K');
  const idempotencyKey = 'voucher-smoke-order-43';
  const placedOrder = await checkoutService.createOrder(checkoutRequest, idempotencyKey);
  assert.equal(placedOrder.order_id, 43);
  assert.deepEqual(capturedOrderBody, checkoutRequest);
  assert.equal(capturedIdempotencyKey, idempotencyKey);

  const me = await profileService.getMe();
  assert.equal(me.roles[0]?.code, 'SUPERADMIN');

  const catalog = await catalogService.listProducts({ page: 1, page_size: 8 });
  assert.equal(catalog.items[0]?.product_id, 960001);
  assert.equal(catalog.items[0]?.imageUrl, 'https://example.com/product.jpg');
  assert.equal(catalog.items[0]?.sku, 'SMOKE-001');
  assert.equal(catalog.items[0]?.selling_price, 199000);
  assert.equal(catalog.items[0]?.status, 'ACTIVE');
  assert.equal(catalog.items[0]?.category, 'Áo');
  assert.equal(catalog.meta.page, 1);

  const meta = await catalogService.getMeta();
  assert.deepEqual(meta.categories, []);

  const cart = await cartService.getCart();
  assert.equal(cart.account_id, account.id);

  const orders = await orderService.getOrders({ page: 1, page_size: 10 });
  assert.equal(orders.meta.page, 1);

  const orderDetail = await orderService.getOrder(42);
  assert.equal(orderDetail.order_code, 'FIDO-42');
  assert.deepEqual(orderDetail.allowed_actions, ['CANCEL']);
  const cancelled = await orderService.cancelOrder(42);
  assert.equal(cancelled.order_status, 'CANCELLED');
  assert.deepEqual(cancelled.allowed_actions, []);

  const policy = await contentService.getPublicPage('shipping-policy');
  assert.equal(policy.page_code, 'shipping-policy');

  const trendQuery = { from: '2026-10-01', to: '2026-10-07', granularity: 'WEEK' } as const;
  assert.equal((await reportService.getSalesTrend(trendQuery)).points[0]?.net_sales, 70);
  assert.equal((await reportService.getOrdersTrend(trendQuery)).points[0]?.total_orders, 1);
  assert.equal((await reportService.getProductPerformance(trendQuery, 5)).items[0]?.net_units, 2);
  const report = await reportService.getOverview('2026-10-01', '2026-10-07');
  assert.equal(report.net_sales, 100000);

  assert.equal(hasApiAccessToken(), true);
  await assert.rejects(() => apiClient.get('/test-unauthorized'));
  assert.equal(hasApiAccessToken(), false, '401 responses must invalidate the reactive auth token');

  malformedLoginResponse = true;
  await assert.rejects(
    () => authService.login('0909000001', 'Fido@123'),
    /Phản hồi từ POST \/auth\/login không hợp lệ\. Trường data\.access_token phải là/,
  );
  assert.equal(
    hasApiAccessToken(),
    false,
    'Malformed login payloads must not publish an access token',
  );
  malformedLoginResponse = false;

  await authService.login('0909000001', 'Fido@123');
  malformedMeResponse = true;
  await assert.rejects(
    () => profileService.getMe(),
    /Phản hồi từ GET \/me không hợp lệ\. Trường data\.permissions\[0\]\.code phải là/,
  );
  malformedMeResponse = false;

  assert.ok(bearerRequestCount >= 6, 'Authenticated requests must include the bearer token');
  process.stdout.write('Đã kiểm tra tích hợp API\n');
} finally {
  authService.logout();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}
