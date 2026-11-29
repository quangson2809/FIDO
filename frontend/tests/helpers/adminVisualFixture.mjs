// Read-only visual scenarios use the established admin-ux HTTP fixture contracts.
export function adminVisualFixture() {
  const date = '2026-10-08T03:00:00Z';
  const reportStatusCounts = {
    PENDING: 2,
    CONFIRMED: 0,
    PREPARING: 0,
    SHIPPING: 0,
    COMPLETED: 1,
    DELIVERY_FAILED: 0,
    CANCELLED: 0,
    RETURNED: 0,
  };
  const permission = { id: 1, code: 'CATALOG_READ', name: 'Xem danh mục' };
  const role = { id: 1, code: 'SUPERADMIN', name: 'Quản trị', description: null };
  const meRole = {
    id: 1,
    code: 'SUPERADMIN',
    name: 'Quản trị',
    description: null,
    status: 'ACTIVE',
  };
  let me = {
    account: {
      id: 1,
      full_name: 'Test Account',
      phone: '0900000000',
      email: null,
      status: 'ACTIVE',
      created_at: date,
      updated_at: date,
    },
    addresses: [],
    roles: [meRole],
    permissions: [],
  };
  const pagination = (data, pageNumber = 1, total = data.length) => ({
    data,
    meta: { page: pageNumber, page_size: 20, total, total_pages: Math.ceil(total / 20) },
  });
  const metadata = {
    categories: [
      { category_id: 1, parent_category_id: null, name: 'Áo', slug: 'ao', status: 'ACTIVE' },
    ],
    brands: [],
    attributes: [
      {
        id: 1,
        code: 'MATERIAL',
        name: 'Chất liệu',
        is_required: true,
        sort_order: 0,
        options: [{ id: 101, attribute_id: 1, value: 'COTTON', label: 'Cotton', sort_order: 0 }],
      },
    ],
  };
  let product = {
    product_id: 1,
    parent_product_id: null,
    child_product_ids: [],
    sku: 'TEE-M-BLACK',
    name: 'Áo thử nghiệm',
    slug: 'ao-thu-nghiem',
    description: null,
    category: metadata.categories[0],
    brand: null,
    category_id: 1,
    brand_id: null,
    selling_price: 200000,
    cost_price: null,
    status: 'ACTIVE',
    images: [],
    parent_product: null,
    children: [],
    attribute_values: [
      {
        attribute_id: 1,
        attribute_code: 'MATERIAL',
        attribute_name: 'Chất liệu',
        attribute_value_id: 101,
        value: 'COTTON',
        label: 'Cotton',
      },
    ],
    created_at: date,
    updated_at: date,
  };
  let order = {
    order_id: 1,
    order_code: 'ORD-001',
    order_status: 'PENDING',
    recipient: { name: 'Test Recipient', phone: '0900111222', email: null, address: 'Hà Nội' },
    items: [],
    subtotal: 200000,
    discount: 0,
    shipping_fee: 0,
    total: 200000,
    completed_at: null,
    returned_at: null,
    created_at: date,
    updated_at: date,
    customer_account_id: 1,
    voucher_id: null,
    payment: {
      payment_status: 'UNPAID',
      amount_due: 200000,
      amount_received: 0,
      amount_refunded: 0,
      collected_by_account_id: null,
      collected_at: null,
      refunded_by_account_id: null,
      refunded_at: null,
    },
    allowed_actions: ['CONFIRM', 'CANCEL'],
  };
  let productPatchAttempts = 0;
  const supplier = {
    supplier_id: 1,
    code: 'SUP-001',
    name: 'Nhà cung cấp mẫu',
    phone: null,
    email: null,
    status: 'ACTIVE',
  };
  let receipt = {
    receipt_id: 1,
    receipt_code: 'GR-001',
    supplier_id: 1,
    warehouse_id: 1,
    receipt_status: 'DRAFT',
    confirmed_at: null,
    created_at: date,
    updated_at: date,
    created_by_account_id: 1,
    confirmed_by_account_id: null,
    items: [{ receipt_item_id: 1, product_id: 1, quantity_received: 2, unit_cost: 100000 }],
  };
  let createdReceipt = null;
  let skuLookupError = false;
  const inventoryRows = [
    {
      warehouse_id: 1,
      product_id: 1,
      sku: 'TEE-M-BLACK',
      product_name: 'Áo thử nghiệm',
      available_quantity: 5,
      version: 0,
      updated_at: date,
    },
    {
      warehouse_id: 1,
      product_id: 2,
      sku: 'TEE-L-WHITE',
      product_name: 'Áo con ' + 'chưacótồn'.repeat(20),
      available_quantity: 0,
      version: 0,
      updated_at: null,
    },
  ];
  let customerError = false;
  let reportError = false;
  let writes = [];
  const reads = [];
  let voucher = {
    id: 27,
    code: 'SAVE10K',
    discount_type: 'FIXED',
    discount_value: 10000,
    minimum_order_value: 0,
    maximum_discount: null,
    starts_at: null,
    ends_at: null,
    usage_limit: null,
    usage_count: 2,
    status: 'ACTIVE',
  };
  let customerRequests = 0;
  const handler = async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v1', '');
    const send = (body, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
        headers: { 'access-control-allow-origin': '*' },
      });
    if (request.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      });
    if (request.method() === 'GET') reads.push({ path, query: url.searchParams });
    if (path === '/admin/vouchers') return send(pagination([voucher]));
    if (path === '/me') return send({ data: me });
    if (path === '/cart')
      return send({ data: { cart_id: 1, account_id: 1, items: [], subtotal: 0 } });
    if (path === '/admin/products/1') return send({ data: product });
    if (path === '/admin/products')
      return send(
        pagination([
          {
            product_id: product.product_id,
            parent_product_id: product.parent_product_id,
            sku: product.sku,
            name: product.name,
            slug: product.slug,
            category: product.category,
            brand: product.brand,
            category_id: product.category_id,
            brand_id: product.brand_id,
            selling_price: product.selling_price,
            cost_price: product.cost_price,
            status: product.status,
            created_at: product.created_at,
            updated_at: product.updated_at,
            thumbnail: null,
          },
        ]),
      );
    if (path === '/admin/orders/1') return send({ data: order });
    if (path === '/admin/orders')
      return send(pagination([{ ...order, payment_status: order.payment.payment_status }]));
    if (path === '/catalog/meta') return send({ data: metadata });
    if (path === '/admin/catalog/meta')
      return send({
        data: metadata,
      });
    if (path === '/admin/customers/1') return send({ message: 'Không tải được hồ sơ' }, 500);
    if (path === '/admin/customers') {
      customerRequests++;
      const q = url.searchParams.get('q');
      if (q === 'slow') await new Promise((resolve) => setTimeout(resolve, 400));
      if (customerError) return send({ message: 'Lỗi danh sách' }, 500);
      return send(
        pagination(
          [
            {
              account_id: 1,
              phone: q || '0900111222',
              email: null,
              order_count: 0,
              last_order_at: null,
            },
          ],
          Number(url.searchParams.get('page') || 1),
          25,
        ),
      );
    }
    if (path === '/admin/reports/overview')
      return reportError
        ? send({ message: 'Báo cáo lỗi' }, 500)
        : send({
            data: {
              from: url.searchParams.get('from'),
              to: url.searchParams.get('to'),
              completed_sales: 123456,
              returned_adjustment: 0,
              net_sales: 123456,
              orders_by_status: reportStatusCounts,
            },
          });
    if (path === '/admin/reports/sales-trend')
      return send({
        data: {
          from: url.searchParams.get('from'),
          to: url.searchParams.get('to'),
          granularity: url.searchParams.get('granularity') || 'DAY',
          timezone: 'Asia/Ho_Chi_Minh',
          points: [
            {
              period_start: url.searchParams.get('from'),
              completed_sales: 123456,
              returned_adjustment: 0,
              net_sales: 123456,
            },
          ],
        },
      });
    if (path === '/admin/reports/orders-trend')
      return send({
        data: {
          from: url.searchParams.get('from'),
          to: url.searchParams.get('to'),
          granularity: url.searchParams.get('granularity') || 'DAY',
          timezone: 'Asia/Ho_Chi_Minh',
          points: [
            {
              period_start: url.searchParams.get('from'),
              total_orders: 3,
              orders_by_status: reportStatusCounts,
            },
          ],
        },
      });
    if (path === '/admin/reports/product-performance')
      return send({
        data: {
          from: url.searchParams.get('from'),
          to: url.searchParams.get('to'),
          limit: Number(url.searchParams.get('limit') || 10),
          items: [
            {
              product_id: 1,
              product_name: 'Áo thử nghiệm',
              thumbnail: null,
              completed_units: 1,
              returned_units: 0,
              net_units: 1,
            },
          ],
        },
      });
    if (path === '/admin/suppliers') return send(pagination([supplier]));
    if (path === '/admin/goods-receipts')
      return send(pagination([receipt, ...(createdReceipt ? [createdReceipt] : [])]));
    if (path === '/admin/goods-receipts/1') return send({ data: receipt });
    if (path === '/admin/goods-receipts/2') return send({ data: createdReceipt });
    if (path === '/admin/inventory') {
      if (skuLookupError && url.searchParams.has('sku'))
        return send({ message: 'Lỗi tìm SKU' }, 500);
      return send(
        pagination(
          inventoryRows.filter(
            (row) =>
              (!url.searchParams.has('sku') || row.sku === url.searchParams.get('sku')) &&
              (!url.searchParams.has('product_id') ||
                row.product_id === Number(url.searchParams.get('product_id'))),
          ),
        ),
      );
    }
    if (path === '/admin/staff-accounts')
      return send(
        pagination(
          [{ account: me.account, roles: [role] }],
          Number(url.searchParams.get('page') || 1),
          25,
        ),
      );
    if (path === '/admin/staff-accounts/1')
      return send({ data: { account: me.account, roles: [role], permissions: [permission] } });
    if (path === '/admin/audit-logs')
      return send(
        pagination(
          [
            {
              id: 1,
              actor_account_id: 1,
              action: 'PRODUCT_UPDATE',
              entity_type: 'PRODUCT',
              entity_id: '1',
              before_data: null,
              after_data: { name: 'Sản phẩm mới' },
              correlation_id: null,
              created_at: date,
            },
          ],
          Number(url.searchParams.get('page') || 1),
          25,
        ),
      );
    if (path === '/admin/access-control')
      return send({
        data: { roles: [{ ...role, permissions: [permission] }], permissions: [permission] },
      });
    if (path === '/admin/content-pages/1')
      return send({
        data: {
          id: 1,
          slug: 'policy',
          title: 'Chính sách',
          content: 'Nội dung gốc',
          status: 'DRAFT',
          updated_at: date,
          updated_by_account_id: 1,
        },
      });
    if (path === '/admin/content-pages')
      return send({
        data: [{ id: 1, slug: 'policy', title: 'Chính sách', status: 'DRAFT', updated_at: date }],
      });
    return send(pagination([]));
  };
  return { handler };
}
