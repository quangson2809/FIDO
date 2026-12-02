import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const replaceEditor = process.argv.includes('--editor-replacement');
const virtualEditor = '\0rich-text-editor-contract';
const server = await createServer({
  server: { port: 5182, strictPort: true },
  plugins: replaceEditor ? [{
    name: 'rich-text-editor-contract',
    enforce: 'pre',
    resolveId(source) {
      return source.endsWith('/shared/components/RichTextEditor') ? virtualEditor : undefined;
    },
    load(id) {
      if (id !== virtualEditor) return;
      return `import { createElement } from 'react';
        export default function Editor({ label, value, onChange, disabled }) {
          return createElement('textarea', {
            'data-editor-replacement': 'true',
            'aria-label': label,
            value,
            disabled,
            onChange: (event) => onChange(event.target.value),
          });
        }`;
    },
  }] : [],
});
await server.listen();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(10000);
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

const timestamp = '2026-10-28T00:00:00Z';
let profile = {
  account: { id: 1, full_name: 'Product admin regression', phone: '0900000000', email: null, status: 'ACTIVE', created_at: timestamp, updated_at: timestamp },
  addresses: [],
  roles: [{ id: 1, code: 'SUPERADMIN', name: 'Quản trị', description: null, status: 'ACTIVE' }],
  permissions: [],
};
const catalogMeta = {
  categories: [
    { category_id: 1, parent_category_id: null, name: 'Áo', slug: 'ao', status: 'ACTIVE' },
    { category_id: 2, parent_category_id: null, name: 'Danh mục ngừng', slug: 'ngung', status: 'INACTIVE' },
  ],
  brands: [{ brand_id: 7, name: 'FIDO', slug: 'fido', status: 'ACTIVE' },
    { brand_id: 8, name: 'Old brand', slug: 'old-brand', status: 'INACTIVE' }],
  attributes: [],
};
const attributes = [
  { id: 11, code: 'COLOR', name: 'Màu sắc', is_required: false, sort_order: 0, options: [
    { id: 111, attribute_id: 11, value: 'BLACK', label: 'Đen', sort_order: 0 },
    { id: 112, attribute_id: 11, value: 'WHITE', label: 'Trắng', sort_order: 1 },
  ] },
  { id: 12, code: 'MATERIAL', name: 'Chất liệu', is_required: true, sort_order: 1, options: [
    { id: 121, attribute_id: 12, value: 'COTTON', label: 'Cotton', sort_order: 0 },
    { id: 122, attribute_id: 12, value: 'LINEN', label: 'Linen', sort_order: 1 },
  ] },
  { id: 13, code: 'WEIGHT', name: 'Định lượng', is_required: false, sort_order: 2, options: [
    { id: 131, attribute_id: 13, value: '180GSM', label: '180 GSM', sort_order: 0 },
    { id: 132, attribute_id: 13, value: '220GSM', label: '220 GSM', sort_order: 1 },
  ] },
  { id: 14, code: 'WATERPROOF', name: 'Chống nước', is_required: false, sort_order: 3, options: [
    { id: 141, attribute_id: 14, value: 'YES', label: 'Có', sort_order: 0 },
    { id: 142, attribute_id: 14, value: 'NO', label: 'Không', sort_order: 1 },
  ] },
];
const adminMeta = { attributes, image_upload: { max_files: 10, max_file_bytes: 32 * 1024 * 1024, max_request_bytes: 64 * 1024 * 1024, content_types: ['image/jpeg', 'image/png', 'image/webp'] } };
catalogMeta.attributes = attributes;
const initialValues = [
  { attribute_id: 11, attribute_code: 'COLOR', attribute_name: 'Màu sắc', attribute_value_id: 111, value: 'BLACK', label: 'Đen' },
  { attribute_id: 12, attribute_code: 'MATERIAL', attribute_name: 'Chất liệu', attribute_value_id: 121, value: 'COTTON', label: 'Cotton' },
  { attribute_id: 13, attribute_code: 'WEIGHT', attribute_name: 'Định lượng', attribute_value_id: 131, value: '180GSM', label: '180 GSM' },
  { attribute_id: 14, attribute_code: 'WATERPROOF', attribute_name: 'Chống nước', attribute_value_id: 142, value: 'NO', label: 'Không' },
];
const valuesFromIds = (ids) => (ids ?? []).map((optionId) => {
  const attribute = attributes.find((item) =>
    item.options.some((option) => option.id === optionId));
  const option = attribute?.options.find((item) => item.id === optionId);
  if (!attribute || !option) throw new Error('Unknown attribute_value_id: ' + optionId);
  return {
    attribute_id: attribute.id,
    attribute_code: attribute.code,
    attribute_name: attribute.name,
    attribute_value_id: option.id,
    value: option.value,
    label: option.label,
  };
});
const initialProduct = {
  product_id: 101, parent_product_id: null, child_product_ids: [], sku: 'TEE-101',
  name: 'Áo thử nghiệm', slug: 'ao-thu-nghiem', description: 'Mô tả gốc',
  category: catalogMeta.categories[1], brand: catalogMeta.brands[1], category_id: 2, brand_id: 8,
  selling_price: 200000, cost_price: 120000, status: 'DRAFT',
  images: [
    { id: 51, image_url: 'https://cdn.example.test/51.png', sort_order: 0 },
    { id: 52, image_url: 'https://cdn.example.test/52.png', sort_order: 1 },
  ],
  created_at: timestamp, updated_at: timestamp, attribute_values: initialValues,
  parent_product: null, children: [],
};
const clone = (value) => structuredClone(value);
const relation = (product) => ({
  product_id: product.product_id,
  parent_product_id: product.parent_product_id,
  sku: product.sku,
  name: product.name,
  slug: product.slug,
  description: product.description,
  category: product.category,
  brand: product.brand,
  category_id: product.category_id,
  brand_id: product.brand_id,
  selling_price: product.selling_price,
  cost_price: product.cost_price,
  status: product.status,
  attribute_values: product.attribute_values,
  images: product.images,
  created_at: product.created_at,
  updated_at: product.updated_at,
});
let products = new Map([[101, clone(initialProduct)]]);
let nextProductId = 202;
let failNextUpload = false;
let loseNextUploadResponse = false;
let holdNextUpload = false;
let releaseUpload;
let notifyUploadStarted;
let failNextCreate = false;
let rejectNextCreateCode;
let loseNextCreateResponse = false;
let holdNextMeta = false;
let releaseMeta;
let notifyMetaStarted;
let holdNextCreate = false;
let releaseCreate;
let notifyCreateStarted;
const requests = [];
const summary = (product) => ({
  product_id: product.product_id, parent_product_id: product.parent_product_id, sku: product.sku,
  name: product.name, thumbnail: product.images.find((image) => image.sort_order === 0)?.image_url ?? null,
  category_id: product.category_id, brand_id: product.brand_id, selling_price: product.selling_price,
  cost_price: product.cost_price, status: product.status, created_at: product.created_at, updated_at: product.updated_at,
});
const send = (route, body, status = 200) => route.fulfill({
  status, contentType: 'application/json', body: JSON.stringify(body),
  headers: { 'access-control-allow-origin': '*' },
});
await page.addInitScript(() => sessionStorage.setItem('fido.accessToken', 'product-regression-token'));
function productDetail(product) {
  const parent = product.parent_product_id === null ? null : products.get(product.parent_product_id);
  const children = [...products.values()].filter((candidate) =>
    candidate.parent_product_id === product.product_id);
  return {
    ...clone(product),
    parent_product: parent ? relation(parent) : null,
    child_product_ids: children.map((child) => child.product_id),
    children: children.map(relation),
  };
}

await page.route('**/api/v1/**', async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname.replace('/api/v1', '');
  const method = request.method();
  const contentType = request.headers()['content-type'] ?? '';
  const rawBody = request.postData();
  const body = rawBody && contentType.includes('application/json') ? JSON.parse(rawBody) : null;
  requests.push({ method, path, query: Object.fromEntries(url.searchParams.entries()), body, contentType, rawBody });
  if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: {
    'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*',
  } });
  if (method === 'GET' && path === '/me') return send(route, { data: profile });
  if (method === 'GET' && path === '/catalog/meta') return send(route, { data: catalogMeta });
  if (method === 'GET' && path === '/admin/catalog/meta') {
    if (holdNextMeta) {
      holdNextMeta = false;
      await new Promise((resolve) => { releaseMeta = resolve; notifyMetaStarted?.(); });
    }
    return send(route, { data: adminMeta });
  }
  if (method === 'GET' && path === '/admin/suppliers') {
    const supplier = { supplier_id: 11, code: 'NCC01', name: 'Xưởng thử nghiệm' };
    return send(route, { data: [supplier], meta: { page: 1, page_size: 20, total: 1, total_pages: 1 } });
  }
  if (method === 'GET' && path === '/admin/products') {
    let all = [...products.values()].map(summary);
    if (url.searchParams.get('root_only') === 'true') {
      const search = (url.searchParams.get('q') ?? '').toLowerCase();
      all = all.filter((product) => product.parent_product_id === null && `${product.sku} ${product.name ?? ''}`.toLowerCase().includes(search));
      const page = Number(url.searchParams.get('page') || 1);
      const size = Number(url.searchParams.get('page_size') || 20);
      return send(route, { data: all.slice((page - 1) * size, page * size), meta: { page, page_size: size, total: all.length, total_pages: Math.ceil(all.length / size) } });
    }
    return send(route, { data: all, meta: {
      page: Number(url.searchParams.get('page') || 1), page_size: Number(url.searchParams.get('page_size') || 20),
      total: all.length, total_pages: 1,
    } });
  }
  if (method === 'POST' && path === '/admin/products') {
    if (rejectNextCreateCode) { const code = rejectNextCreateCode; rejectNextCreateCode = undefined; return send(route, { code, message: 'Product SKU already exists.' }, 409); }
    if (failNextCreate) { failNextCreate = false; return send(route, { message: 'create rejected' }, 400); }
    if (holdNextCreate) {
      holdNextCreate = false;
      await new Promise((resolve) => { releaseCreate = resolve; notifyCreateStarted(); });
    }
    const id = nextProductId++;
    const product = {
      ...clone(initialProduct), product_id: id, parent_product_id: body.parent_product_id ?? null,
      child_product_ids: [], sku: body.sku, name: body.name ?? null, slug: body.slug ?? null,
      description: body.description ?? null,
      category: body.category_id == null ? null : catalogMeta.categories.find((item) => item.category_id === body.category_id) ?? null,
      brand: body.brand_id == null ? null : catalogMeta.brands.find((item) => item.brand_id === body.brand_id) ?? null,
      category_id: body.category_id ?? null, brand_id: body.brand_id ?? null,
      selling_price: body.selling_price, cost_price: body.cost_price ?? null, status: body.status ?? 'DRAFT',
      images: [], attribute_values: valuesFromIds(body.attribute_value_ids), parent_product: null, children: [],
    };
    products.set(id, product);
    if (loseNextCreateResponse) { loseNextCreateResponse = false; return route.abort('failed'); }
    return send(route, { data: clone(product) }, 201);
  }
  const uploadMatch = path.match(/^\/admin\/products\/(\d+)\/images$/);
  if (method === 'POST' && uploadMatch) {
    const id = Number(uploadMatch[1]);
    if (holdNextUpload) {
      holdNextUpload = false;
      await new Promise((resolve) => { releaseUpload = resolve; notifyUploadStarted?.(); });
    }
    if (failNextUpload) { failNextUpload = false; return send(route, { message: 'storage temporarily unavailable' }, 502); }
    const product = products.get(id);
    if (!product) return send(route, { message: 'Product not found' }, 404);
    assert.ok(contentType.includes('multipart/form-data'), 'image upload uses multipart form data');
    assert.ok(rawBody?.includes('filename="shirt.png"') || rawBody?.includes('filename="retry-shirt.png"'), 'upload contains selected image');
    const start = product.images.length;
    const uploadedNames = [...rawBody.matchAll(/filename="([^"]+)"/g)].map((match) => match[1]);
    product.images = [...product.images, ...uploadedNames.map((name, index) => ({ id: id * 10 + start + index + 1, image_url: 'https://cdn.example.test/' + name, sort_order: start + index }))]
      .map((image, index) => ({ ...image, sort_order: index, }));
    if (loseNextUploadResponse) { loseNextUploadResponse = false; return route.abort('failed'); }
    return send(route, { data: clone(product) }, 201);
  }
  const reorderMatch = path.match(/^\/admin\/products\/(\d+)\/images$/);
  if (method === 'PATCH' && reorderMatch) {
    const product = products.get(Number(reorderMatch[1]));
    if (!product) return send(route, { message: 'Product not found' }, 404);
    const byId = new Map(body.images.map((image) => [image.image_id, image.sort_order]));
    product.images = product.images.map((image) => ({ ...image, sort_order: byId.get(image.id) ?? image.sort_order }))
      .sort((left, right) => left.sort_order - right.sort_order)
      .map((image, index) => ({ ...image, sort_order: index, }));
    return send(route, { data: clone(product) });
  }
  const imageDeleteMatch = path.match(/^\/admin\/products\/(\d+)\/images\/(\d+)$/);
  if (method === 'DELETE' && imageDeleteMatch) {
    const product = products.get(Number(imageDeleteMatch[1]));
    if (!product) return send(route, { message: 'Product not found' }, 404);
    product.images = product.images.filter((image) => image.id !== Number(imageDeleteMatch[2]))
      .map((image, index) => ({ ...image, sort_order: index, }));
    return route.fulfill({ status: 204, body: '', headers: { 'access-control-allow-origin': '*' } });
  }
  const detailMatch = path.match(/^\/admin\/products\/(\d+)$/);
  if (method === 'GET' && detailMatch) {
    const product = products.get(Number(detailMatch[1]));
    if (!product) return send(route, { message: 'Product not found' }, 404);
    return send(route, { data: productDetail(product) });
  }
  if (method === 'PATCH' && detailMatch) {
    const product = products.get(Number(detailMatch[1]));
    if (!product) return send(route, { message: 'Product not found' }, 404);
    Object.assign(product, body);
    if (Object.hasOwn(body, 'category_id')) {
      product.category_id = body.category_id;
      product.category = body.category_id == null ? null : catalogMeta.categories.find((item) => item.category_id === body.category_id) ?? null;
    }
    if (Object.hasOwn(body, 'brand_id')) {
      product.brand_id = body.brand_id;
      product.brand = body.brand_id == null ? null : catalogMeta.brands.find((item) => item.brand_id === body.brand_id) ?? null;
    }
    if (Object.hasOwn(body, 'attribute_value_ids')) product.attribute_values = valuesFromIds(body.attribute_value_ids);
    product.updated_at = timestamp;
    return send(route, { data: productDetail(product) });
  }
  if (method === 'DELETE' && detailMatch) {
    products.delete(Number(detailMatch[1]));
    return route.fulfill({ status: 204, body: '', headers: { 'access-control-allow-origin': '*' } });
  }
  return send(route, { message: 'Unhandled request: ' + method + ' ' + path }, 404);
});

const verifyDetailImageSelection = async () => {
  const originalLimits = adminMeta.image_upload;
  adminMeta.image_upload = { ...originalLimits, max_file_bytes: 1024, max_request_bytes: 1500 };
  await page.goto('http://localhost:5182/admin/products/101', { waitUntil: 'domcontentloaded' });
  const gallery = page.locator('#product-images');
  const input = gallery.getByLabel('Chọn ảnh sản phẩm');
  const file = (name, size = 16, mimeType = 'image/png') => ({ name, mimeType, buffer: Buffer.alloc(size) });
  const assertPending = async (expected) => {
    assert.deepEqual(await gallery.locator('figcaption').filter({ hasNot: page.locator('button') }).allTextContents(), expected);
    assert.equal(await gallery.getByRole('button', { name: /^Bỏ ảnh / }).count(), expected.length);
  };
  await input.setInputFiles(file('shirt.png'));
  await input.setInputFiles(file('retry-shirt.png'));
  await assertPending(['shirt.png', 'retry-shirt.png']);
  assert.equal(await input.inputValue(), '', 'reset file input after each selection');
  await input.setInputFiles([]);
  await assertPending(['shirt.png', 'retry-shirt.png']);
  const removeImage = gallery.getByRole('button', { name: 'Bỏ ảnh shirt.png', exact: true });
  const removeStyle = await removeImage.evaluate((button) => {
    const style = getComputedStyle(button);
    return { border: style.borderTopWidth, height: button.getBoundingClientRect().height };
  });
  assert.equal(removeStyle.border, '1px');
  assert.ok(removeStyle.height >= 44);
  await removeImage.click();
  await assertPending(['retry-shirt.png']);
  await input.setInputFiles(file('shirt.png'));
  await assertPending(['retry-shirt.png', 'shirt.png']);
  await gallery.getByRole('button', { name: 'Đưa ảnh 2 lên trước', exact: true }).first().click();
  await assertPending(['shirt.png', 'retry-shirt.png']);

  // Validate the accumulated queue before sending any multipart request.
  const uploads = () => requests.filter((item) => item.method === 'POST' && item.path === '/admin/products/101/images');
  await input.setInputFiles(Array.from({ length: 9 }, (_, i) => file(`extra-${i}.png`)));
  await gallery.getByRole('button', { name: 'Tải 11 ảnh', exact: true }).click();
  await page.getByText('Mỗi lần tải tối đa 10 ảnh. Bỏ bớt ảnh để tiếp tục.', { exact: true }).waitFor();
  assert.equal(uploads().length, 0);
  for (let i = 0; i < 9; i++) await gallery.getByRole('button', { name: `Bỏ ảnh extra-${i}.png`, exact: true }).click();
  await input.setInputFiles(file('invalid.txt', 16, 'text/plain'));
  await gallery.getByRole('button', { name: 'Tải 3 ảnh', exact: true }).click();
  await page.getByText('Ảnh "invalid.txt" không thuộc định dạng JPEG, PNG hoặc WebP được hỗ trợ.', { exact: true }).waitFor();
  assert.equal(uploads().length, 0);
  await gallery.getByRole('button', { name: 'Bỏ ảnh invalid.txt', exact: true }).click();
  await input.setInputFiles(file('oversized.png', 1025));
  await gallery.getByRole('button', { name: 'Tải 3 ảnh', exact: true }).click();
  await page.getByText(/Ảnh "oversized.png" vượt giới hạn/).waitFor();
  assert.equal(uploads().length, 0);
  await gallery.getByRole('button', { name: 'Bỏ ảnh oversized.png', exact: true }).click();
  await input.setInputFiles([file('large-a.png', 750), file('large-b.png', 750)]);
  await gallery.getByRole('button', { name: 'Tải 4 ảnh', exact: true }).click();
  await page.getByText('Tổng dung lượng ảnh vượt giới hạn một lần tải. Bỏ bớt ảnh để tiếp tục.', { exact: true }).waitFor();
  assert.equal(uploads().length, 0);
  await gallery.getByRole('button', { name: 'Bỏ ảnh large-a.png', exact: true }).click();
  await gallery.getByRole('button', { name: 'Bỏ ảnh large-b.png', exact: true }).click();

  // A failed upload keeps the queue for retry; in-flight edits remain disabled.
  holdNextUpload = true;
  failNextUpload = true;
  const started = new Promise((resolve) => { notifyUploadStarted = resolve; });
  await gallery.getByRole('button', { name: 'Tải 2 ảnh', exact: true }).click();
  await started;
  assert.equal(await input.isDisabled(), true);
  for (const button of await gallery.getByRole('button').all()) assert.equal(await button.isDisabled(), true);
  releaseUpload();
  await page.getByText('Không thể tải ảnh sản phẩm.', { exact: true }).waitFor();
  await assertPending(['shirt.png', 'retry-shirt.png']);
  assert.equal(await input.isEnabled(), true);
  await gallery.getByRole('button', { name: 'Tải 2 ảnh', exact: true }).click();
  await page.getByText('Đã tải ảnh sản phẩm.', { exact: true }).waitFor();
  await assertPending([]);
  assert.equal(uploads().length, 2);
  assert.deepEqual([...uploads().at(-1).rawBody.matchAll(/filename="([^"]+)"/g)].map((match) => match[1]), ['shirt.png', 'retry-shirt.png']);
  assert.equal(products.get(101).images.length, 4, 'upload preserves existing gallery images');
  assert.equal(await gallery.getByRole('button', { name: /^Tải .*ảnh$/ }).isDisabled(), true);
  await input.setInputFiles(file('shirt.png'));
  await gallery.getByRole('button', { name: 'Bỏ ảnh shirt.png', exact: true }).click();
  await assertPending([]);
  await input.setInputFiles(file('shirt.png'));
  await assertPending(['shirt.png']);
  await gallery.getByRole('button', { name: 'Bỏ ảnh shirt.png', exact: true }).click();
  assert.deepEqual(pageErrors, [], 'no uncaught runtime errors in image selection');
  products = new Map([[101, clone(initialProduct)]]);
  adminMeta.image_upload = originalLimits;
  requests.length = 0;
  process.stdout.write('Đã kiểm tra chọn và quản lý ảnh trong chi tiết sản phẩm\n');
};

async function verifyEditorReplacement() {
  await page.goto('http://localhost:5182/admin/products/new');
  const editor = page.locator('[data-editor-replacement=true]');
  await editor.fill('<p><strong>Ảnh hưởng nhỏ</strong></p>');
  await page.getByLabel('SKU *').fill('EDITOR-CONTRACT');
  await page.getByLabel('Giá bán (VND) *').fill('100000');
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.getByText(/đã được tạo/).waitFor();
  const id = nextProductId - 1;
  assert.equal(products.get(id).description, '<p><strong>Ảnh hưởng nhỏ</strong></p>');
  await page.goto('http://localhost:5182/admin/products/' + id + '?edit=1');
  await editor.waitFor();
  assert.equal(await editor.inputValue(), '<p><strong>Ảnh hưởng nhỏ</strong></p>');
  await editor.fill('<p>Đã sửa</p>');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await page.locator('dd p').filter({ hasText: 'Đã sửa' }).waitFor();
  assert.equal(products.get(id).description, '<p>Đã sửa</p>');
  assert.deepEqual(pageErrors, []);
  console.log('Đã kiểm tra thay editor tại ranh giới HTML trong form tạo và chỉnh sửa sản phẩm');
}

try {
  if (replaceEditor) await verifyEditorReplacement();
  else await verifyDetailImageSelection();
  if (!replaceEditor && !process.argv.includes('--images-only')) {
  await page.goto('http://localhost:5182/admin/products', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Sản phẩm', level: 1, exact: true }).waitFor();
  await page.getByText('TEE-101', { exact: true }).waitFor();

  await page.getByLabel('Tìm sản phẩm').fill('TEE');
  await page.getByLabel('Lọc danh mục').selectOption('1');
  await page.getByLabel('Lọc thương hiệu').selectOption('7');
  await page.getByLabel('Lọc trạng thái').selectOption('DRAFT');
  await page.getByLabel('Lọc theo mã sản phẩm cha').fill('101');
  await page.getByLabel('Kích thước trang').selectOption('50');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  const listRequest = requests.filter((item) => item.method === 'GET' && item.path === '/admin/products').at(-1);
  assert.deepEqual(listRequest?.query, { q: 'TEE', category_id: '1', brand_id: '7', parent_product_id: '101', status: 'DRAFT', page: '1', page_size: '50' });

  await page.getByRole('link', { name: 'Thêm sản phẩm', exact: true }).click();
  await page.waitForURL('**/admin/products/new');
  const sections = page.getByRole('navigation', { name: 'Các phần tạo sản phẩm' });
  await sections.waitFor();
  assert.deepEqual(await sections.getByRole('link').allTextContents(),
    ['Thông tin cơ bản', 'Loại và quan hệ', 'Ảnh và gallery', 'Giá và tồn kho', 'Thuộc tính']);
  await sections.getByRole('link', { name: 'Giá và tồn kho', exact: true }).click();
  await page.waitForFunction(() => document.activeElement?.id === 'create-product-pricing');
  await page.getByLabel('SKU *').fill('TEE-NEW');
  await page.getByLabel('Tên sản phẩm').fill('Áo mới');
  await page.getByLabel('Đường dẫn').fill('ao-moi');
  await page.getByRole('button', { name: 'Chọn sản phẩm cha', exact: true }).click();
  await page.getByRole('button', { name: /^Chọn TEE-101/ }).click();
  await page.getByLabel('Danh mục sản phẩm').selectOption('1');
  await page.getByLabel('Thương hiệu sản phẩm').selectOption('7');
  await page.getByLabel('Giá bán (VND) *').fill('320000');
  await page.getByLabel('Giá vốn (VND, tùy chọn)').fill('190000');
  await page.getByLabel('Số lượng tồn đầu kỳ').fill('20');
  const supplier = page.getByLabel('Chọn nhà cung cấp', { exact: true });
  await supplier.getByRole('option', { name: /Xưởng thử nghiệm/ }).waitFor({ state: 'attached' });
  await supplier.selectOption('11');
  await page.getByLabel('Đơn giá nhập (VND)').fill('170000');
  const descriptionEditor = page.getByRole('textbox', { name: 'Mô tả', exact: true });
  await descriptionEditor.fill('Sản phẩm độc lập theo hợp đồng sản phẩm');
  await descriptionEditor.press('Control+a');
  const bold = page.getByRole('button', { name: 'In đậm', exact: true });
  await bold.press('Enter');
  await descriptionEditor.locator('strong').waitFor();
  assert.equal(await bold.getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await descriptionEditor.locator('strong').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Làm lại', exact: true }).click();
  await descriptionEditor.locator('strong').waitFor();
  await page.getByLabel('Giá trị thuộc tính COLOR').selectOption('112');
  await page.getByLabel('Giá trị thuộc tính MATERIAL').selectOption('121');
  await page.getByLabel('Giá trị thuộc tính WEIGHT').selectOption('132');
  await page.getByLabel('Giá trị thuộc tính WATERPROOF').selectOption('141');
  await page.getByLabel('Chọn ảnh sản phẩm mới', { exact: true }).setInputFiles({ name: 'shirt.png', mimeType: 'image/png', buffer: Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]) });
  failNextUpload = true;
  await page.getByRole('button', { name: 'Tạo và kích hoạt', exact: true }).click();
  await page.getByText('Chỉ còn bước tải ảnh', { exact: false }).waitFor();
  assert.equal(requests.filter((item) => item.method === 'POST' && item.path === '/admin/products').length, 1);
  assert.deepEqual(requests.find((item) => item.method === 'POST' && item.path === '/admin/products')?.body, {
    sku: 'TEE-NEW', name: 'Áo mới', slug: 'ao-moi', description: '<p><strong>Sản phẩm độc lập theo hợp đồng sản phẩm</strong></p>',
    parent_product_id: 101, category_id: 1, brand_id: 7, selling_price: 320000, cost_price: 190000, status: 'ACTIVE',
    attribute_value_ids: [112, 121, 132, 141],
    initial_stock: { quantity: 20, supplier_id: 11, unit_cost: 170000 },
  });
  await page.getByLabel('Chọn ảnh sản phẩm mới', { exact: true }).setInputFiles({ name: 'retry-shirt.png', mimeType: 'image/png', buffer: Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]) });
  await page.getByRole('button', { name: 'Thử tải ảnh lại', exact: true }).click();
  await page.getByRole('heading', { name: 'Thông tin sản phẩm mới', exact: true }).waitFor({ state: 'detached' });
  await page.getByText('Sản phẩm #202 đã được tạo.', { exact: true }).waitFor();
  assert.equal(requests.filter((item) => item.method === 'POST' && item.path === '/admin/products').length, 1, 'retry must not create duplicate Product');

  // The parent detail must expose every direct child as a navigable Product,
  // and the child detail must provide a route back to its parent.
  await page.goto('http://localhost:5182/admin/products/101', { waitUntil: 'domcontentloaded' });
  const relations = page.getByRole('region', { name: 'Quan hệ sản phẩm' });
  await relations.getByText('TEE-NEW', { exact: true }).waitFor();
  await relations.getByText('Trắng', { exact: true }).waitFor();
  await relations.getByText('320.000₫', { exact: true }).waitFor();
  const childLoaded = page.waitForResponse((response) => response.url().endsWith('/admin/products/202')
    && response.request().method() === 'GET');
  await relations.getByRole('link', { name: 'Xem chi tiết Sản phẩm #202' }).click();
  await childLoaded;
  await page.waitForURL('**/admin/products/202');
  await page.getByRole('heading', { name: 'Áo mới', exact: true }).waitFor();
  assert.ok(requests.some((item) =>
    item.method === 'GET' && item.path === '/admin/products/202'),
  'child navigation loads the independent sản phẩm detail');
  await page.locator('dd strong').filter({ hasText: 'Sản phẩm độc lập' }).waitFor();
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await descriptionEditor.locator('strong').waitFor();
  await descriptionEditor.press('Control+a');
  await descriptionEditor.evaluate((element) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/html',
      '<h3 data-align="center" style="margin:0" onclick="">Vải <strong><em>mềm</em></strong></h3>' +
      '<ol start="2"><li><p><u>Chi tiết</u><sup>2</sup><sub>1</sub></p></li></ol>' +
      '<p><span data-font="serif" data-color="forest" data-highlight="sage">Phối màu</span>' +
      '<a href="/products">Xem thêm</a></p><iframe title="omitted"></iframe>');
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  });
  await descriptionEditor.locator('h3 strong em').waitFor();
  assert.equal(await descriptionEditor.locator('h3').getAttribute('data-align'), 'center');
  assert.equal(await descriptionEditor.locator('h3[style],h3[onclick],iframe').count(), 0);
  assert.equal(await descriptionEditor.locator('ol').getAttribute('start'), '2');
  assert.equal(await descriptionEditor.locator('[data-font=serif] [data-color=forest], [data-color=forest] [data-font=serif]').count(), 1);
  await descriptionEditor.press('Control+a');
  const copiedHtml = await descriptionEditor.evaluate((element) => {
    const clipboardData = new DataTransfer();
    element.dispatchEvent(new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true }));
    return clipboardData.getData('text/html');
  });
  assert.match(copiedHtml, /data-align="center"/);
  await descriptionEditor.getByRole('link', { name: 'Xem thêm' }).click();
  await page.getByRole('button', { name: 'Liên kết', exact: true }).click();
  const linkAddress = page.getByRole('textbox', { name: 'Địa chỉ liên kết', exact: true });
  assert.equal(await linkAddress.inputValue(), '/products');
  await linkAddress.fill('/categories/1');
  await linkAddress.press('Enter');
  assert.equal(await descriptionEditor.getByRole('link', { name: 'Xem thêm' }).getAttribute('href'), '/categories/1');
  await mkdir('.browser-evidence', { recursive: true });
  await descriptionEditor.scrollIntoViewIfNeeded();
  await page.screenshot({ path: '.browser-evidence/admin-rich-text-editor.png' });
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await page.locator('dd h3').filter({ hasText: 'Vải mềm' }).waitFor();
  assert.match(products.get(202).description, /data-align="center"/);
  assert.match(products.get(202).description, /<sup>2<\/sup><sub>1<\/sub>/);
  assert.doesNotMatch(products.get(202).description, /style=|onclick=|<iframe/);
  await page.getByRole('region', { name: 'Quan hệ sản phẩm' })
    .getByRole('link', { name: 'Xem Sản phẩm cha #101' }).click();
  await page.waitForURL('**/admin/products/101');
  await page.getByRole('heading', { name: 'Áo thử nghiệm', exact: true }).waitFor();

  await page.goto('http://localhost:5182/admin/products/101?edit=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Chỉnh sửa sản phẩm', exact: true }).waitFor();
  await descriptionEditor.getByText('Mô tả gốc', { exact: true }).waitFor();
  await page.getByLabel('Giá bán (VND)').fill('250000');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await page.getByText('250.000₫', { exact: true }).waitFor();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101').at(-1)?.body, { selling_price: 250000 });

  const legacyDescription = '<section class="product-info-new"><h4>Vải <strong>bền</strong></h4>'
    + '<figure><img src="/images/about/palette.svg" alt="Ảnh cũ"><figcaption>Mẫu vải</figcaption></figure>'
    + '<p><small>Chi tiết cũ</small><br>Dòng tiếp theo</p></section>';
  products.get(101).description = legacyDescription;
  await page.goto('http://localhost:5182/admin/products/101?edit=1');
  await descriptionEditor.locator('section.product-info-new figure img[src]').waitFor({ state: 'attached' });
  await descriptionEditor.press('Control+End');
  await page.keyboard.insertText(' thêm');
  await descriptionEditor.getByText(/Dòng tiếp theo thêm/).waitFor();
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await descriptionEditor.getByText(/Dòng tiếp theo thêm/).waitFor({ state: 'detached' });
  await page.getByLabel('Giá bán (VND)').fill('251000');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await page.getByText('251.000₫', { exact: true }).waitFor();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101').at(-1)?.body, { selling_price: 251000 });
  assert.equal(products.get(101).description, legacyDescription);

  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await page.getByLabel('Giá trị thuộc tính MATERIAL').selectOption('122');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101').at(-1)?.body?.attribute_value_ids, [111, 122, 131, 142]);

  // Partial metadata must preserve both an unavailable Option and an absent Attribute.
  adminMeta.attributes = attributes.filter((attribute) => attribute.id !== 14).map((attribute) =>
    attribute.id === 11 ? { ...attribute, options: attribute.options.filter((option) => option.id !== 111) } : attribute);
  await page.goto('http://localhost:5182/admin/products/101', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  assert.equal(await page.getByLabel('Giá trị thuộc tính COLOR').inputValue(), '111');
  assert.equal(await page.getByLabel('Giá trị thuộc tính MATERIAL').inputValue(), '122');
  await page.getByLabel('Giá bán (VND)').fill('260000');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101').at(-1)?.body,
    { selling_price: 260000 });
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
  await page.getByLabel('Giá trị thuộc tính MATERIAL').selectOption('121');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101').at(-1)?.body,
    { attribute_value_ids: [111, 121, 131, 142] });
  adminMeta.attributes = attributes;
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();

  await page.getByLabel('Danh mục sản phẩm').selectOption('');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101').at(-1)?.body, { category_id: null });

  await page.getByRole('button', { name: 'Đưa ảnh 2 lên trước', exact: true }).click();
  assert.deepEqual(requests.filter((item) => item.method === 'PATCH' && item.path === '/admin/products/101/images').at(-1)?.body, {
    images: [{ image_id: 52, sort_order: 0 }, { image_id: 51, sort_order: 1 }],
  });
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Xóa ảnh 51', exact: true }).click();
  assert.ok(requests.some((item) => item.method === 'DELETE' && item.path === '/admin/products/101/images/51'));
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Xóa sản phẩm', exact: true }).click();
  await page.getByRole('heading', { name: 'Sản phẩm', level: 1, exact: true }).waitFor();
  assert.ok(requests.some((item) => item.method === 'DELETE' && item.path === '/admin/products/101'));
  const createRequests = () => requests.filter((item) => item.method === 'POST' && item.path === '/admin/products');
  const prepareCreate = async (sku, withImage = false) => {
    await page.getByRole('link', { name: 'Thêm sản phẩm', exact: true }).click();
    await page.getByLabel('SKU *').fill(sku);
    await page.getByLabel('Giá bán (VND) *').fill('100000');
    if (withImage) await page.getByLabel('Chọn ảnh sản phẩm mới', { exact: true }).setInputFiles({
      name: 'shirt.png', mimeType: 'image/png', buffer: Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]),
    });
  };
  const submitNew = async (label) => {
    const response = page.waitForResponse((reply) => reply.url().endsWith('/admin/products') && reply.request().method() === 'POST' && reply.status() === 201);
    await page.getByRole('button', { name: label, exact: true }).click();
    const id = (await (await response).json()).data.product_id;
    await page.getByText('Sản phẩm #' + id + ' đã được tạo.', { exact: true }).waitFor();
    return id;
  };
  await prepareCreate('CREATE-REJECT');
  failNextCreate = true;
  const sizeBeforeFailure = products.size;
  await page.getByRole('button', { name: /^(Tạo sản phẩm|Lưu nháp)$/, exact: true }).click();
  await page.getByText('Không thể tạo sản phẩm.', { exact: true }).waitFor();
  assert.equal(products.size, sizeBeforeFailure, 'failed Create must not claim a new persisted Product');
  await page.getByLabel('SKU *').fill('NO-IMAGE');
  const beforeDoubleSubmit = createRequests().length;
  const createStarted = new Promise((resolve) => { notifyCreateStarted = resolve; });
  holdNextCreate = true;
  await descriptionEditor.fill('Mô tả nháp');
  await descriptionEditor.press('Control+a');
  await page.getByRole('button', { name: 'In nghiêng', exact: true }).click();
  await descriptionEditor.locator('em').waitFor();
  await page.getByRole('button', { name: /^(Tạo sản phẩm|Lưu nháp)$/, exact: true }).evaluate((button) => {
    button.form.requestSubmit();
    button.form.requestSubmit();
  });
  await page.getByRole('button', { name: 'Đang tạo sản phẩm...', exact: true }).waitFor();
  await createStarted;
  await page.waitForFunction(() => document.querySelector('[role="textbox"][aria-multiline="true"]')?.getAttribute('contenteditable') === 'false');
  assert.equal(await descriptionEditor.getAttribute('aria-readonly'), 'true');
  assert.ok(await page.getByRole('button', { name: 'In nghiêng', exact: true }).isDisabled());
  assert.equal(createRequests().length, beforeDoubleSubmit + 1, 'synchronous duplicate submit must send Create once');
  const createdResponse = page.waitForResponse((response) => response.url().endsWith('/admin/products')
    && response.request().method() === 'POST');
  releaseCreate();
  await createdResponse;
  const noImageId = nextProductId - 1;
  await page.getByText('Sản phẩm #' + noImageId + ' đã được tạo.', { exact: true }).waitFor();
  assert.equal(products.get(noImageId).images.length, 0);
  assert.equal(products.get(noImageId).description, '<p><em>Mô tả nháp</em></p>');
  assert.equal(products.get(noImageId).status, 'DRAFT');
  assert.equal(createRequests().at(-1).body.initial_stock, undefined);

  await prepareCreate('WITH-IMAGE', true);
  const withImageId = nextProductId;
  await page.getByRole('button', { name: /^(Tạo sản phẩm|Lưu nháp)$/, exact: true }).click();
  await page.getByText('Sản phẩm #' + withImageId + ' đã được tạo.', { exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Thông tin sản phẩm mới', exact: true }).waitFor({ state: 'detached' });
  assert.equal(products.get(nextProductId - 1).images.length, 1);

  for (const action of ['Hoàn tất, không tải thêm ảnh', 'Đóng form (sản phẩm đã lưu)', 'Mở sản phẩm đã tạo']) {
    await prepareCreate('RECOVER-' + action, true);
    failNextUpload = true;
    await page.getByRole('button', { name: /^(Tạo sản phẩm|Lưu nháp)$/, exact: true }).click();
    await page.getByText('Chỉ còn bước tải ảnh', { exact: false }).waitFor();
    const saved = nextProductId - 1;
    const posts = createRequests().length;
    assert.ok(products.has(saved));
    await page.getByRole('button', { name: action, exact: true }).click();
    if (action === 'Mở sản phẩm đã tạo') {
      await page.waitForURL('**/admin/products/' + saved);
      await page.getByRole('heading', { name: 'RECOVER-' + action, exact: true }).waitFor();
    } else {
      await page.getByText('Sản phẩm #' + saved + ' đã được tạo.', { exact: true }).waitFor();
    }
    assert.equal(createRequests().length, posts);
    assert.ok(products.has(saved), 'closing or finishing must not delete the saved Product');
    assert.equal(products.get(saved).images.length, 0);
    assert.ok(!requests.some((item) => item.method === 'DELETE' && item.path === '/admin/products/' + saved));
  }
  // Creation starts from a root Product without inheriting its data.
  const parentId = nextProductId - 1;
  await page.getByRole('button', { name: 'Tạo sản phẩm con', exact: true }).click();
  await page.waitForURL('**/admin/products/new?parent_product_id=' + parentId);
  await page.getByText(products.get(parentId).sku, { exact: true }).first().waitFor();
  assert.equal(await page.getByLabel('SKU *').inputValue(), '');
  assert.equal(await page.getByLabel('Giá bán (VND) *').inputValue(), '');
  await page.getByLabel('SKU *').fill('CHILD-FROM-DETAIL');
  await page.getByLabel('Giá bán (VND) *').fill('0');
  assert.equal(await page.getByLabel('Số lượng tồn đầu kỳ').inputValue(), '');
  await page.getByLabel('Số lượng tồn đầu kỳ').fill('5');
  const postsBeforeStockValidation = createRequests().length;
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.locator('#product-create-supplierId[aria-invalid="true"]').waitFor();
  assert.equal(createRequests().length, postsBeforeStockValidation);
  await page.getByLabel('Chọn nhà cung cấp', { exact: true }).selectOption('11');
  await page.getByLabel('Đơn giá nhập (VND)').fill('10000');
  await submitNew('Lưu nháp');
  const childRequest = createRequests().at(-1).body;
  assert.equal(childRequest.status, 'DRAFT');
  assert.deepEqual(childRequest.initial_stock, { quantity: 5, supplier_id: 11, unit_cost: 10000 });
  const newChild = products.get(nextProductId - 1);
  assert.equal(newChild.parent_product_id, parentId);
  assert.equal(newChild.selling_price, 0);
  assert.equal(newChild.name, null);
  assert.equal(newChild.category_id, null);
  assert.deepEqual(newChild.attribute_values, []);
  await page.goto('http://localhost:5182/admin/products/' + newChild.product_id);
  await page.getByRole('heading', { name: 'CHILD-FROM-DETAIL', exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Tạo sản phẩm con', exact: true }).count(), 0);

  // Basic fields remain usable while metadata is pending; minimal DRAFT needs no references.
  const metadataStarted = new Promise((resolve) => { notifyMetaStarted = resolve; });
  holdNextMeta = true;
  await page.goto('http://localhost:5182/admin/products/new');
  await metadataStarted;
  await page.getByLabel('SKU *').fill('DRAFT-WITHOUT-META');
  await page.getByLabel('Giá bán (VND) *').fill('0');
  await submitNew('Lưu nháp');
  const metadataReleased = page.waitForResponse((response) => response.url().endsWith('/admin/catalog/meta'));
  releaseMeta();
  await metadataReleased;
  await prepareCreate('ACTIVE-NEEDS-OPTIONS');
  await page.getByLabel('Giá trị thuộc tính MATERIAL').waitFor();
  const beforeRequired = createRequests().length;
  await page.getByRole('button', { name: 'Tạo và kích hoạt', exact: true }).click();
  await page.locator('#product-create-attribute-12[aria-invalid="true"]').waitFor();
  assert.equal(createRequests().length, beforeRequired);
  await page.getByLabel('Giá trị thuộc tính MATERIAL').selectOption('121');
  await submitNew('Tạo và kích hoạt');

  // A safe public server code is attached to SKU, without discarding the form.
  await prepareCreate('DUPLICATE-SKU');
  rejectNextCreateCode = 'PRODUCT_SKU_ALREADY_EXISTS';
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.locator('#product-create-sku[aria-invalid="true"]').waitFor();
  await page.waitForFunction(() => document.activeElement?.id === 'product-create-sku');
  assert.equal(await page.getByLabel('Giá bán (VND) *').inputValue(), '100000');
  await page.getByLabel('SKU *').fill('CORRECTED-SKU');
  await submitNew('Lưu nháp');

  // Metadata refresh must never erase an Option selection silently.
  await prepareCreate('METADATA-CHANGED');
  await page.getByLabel('Giá trị thuộc tính MATERIAL').selectOption('121');
  adminMeta.attributes = attributes.filter((attribute) => attribute.id !== 12);
  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith('/admin/catalog/meta')),
    page.getByRole('button', { name: 'Tải lại thuộc tính và danh mục', exact: true }).click(),
  ]);
  await page.getByRole('button', { name: 'Bỏ lựa chọn #12', exact: true }).waitFor();
  const beforeMissing = createRequests().length;
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.getByText('Một giá trị thuộc tính không còn trong danh sách.', { exact: false }).waitFor();
  assert.equal(createRequests().length, beforeMissing);
  adminMeta.attributes = attributes;
  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith('/admin/catalog/meta')),
    page.getByRole('button', { name: 'Tải lại thuộc tính và danh mục', exact: true }).click(),
  ]);
  await page.getByLabel('Giá trị thuộc tính MATERIAL').waitFor();
  assert.equal(await page.getByLabel('Giá trị thuộc tính MATERIAL').inputValue(), '121');
  await submitNew('Lưu nháp');
  assert.deepEqual(products.get(nextProductId - 1).attribute_values.map((value) => value.attribute_value_id), [121]);

  // Batch entry retains only explicitly chosen fields and always clears SKU, Options and images.
  await prepareCreate('BATCH-ONE', true);
  await page.getByLabel('Danh mục sản phẩm').selectOption('1');
  await page.getByLabel('Thương hiệu sản phẩm').selectOption('7');
  await page.getByRole('checkbox', { name: 'Giữ danh mục', exact: true }).check();
  await page.getByLabel('Giá trị thuộc tính MATERIAL').selectOption('121');
  await submitNew('Lưu và tạo tiếp');
  assert.equal(await page.getByLabel('SKU *').inputValue(), '');
  assert.equal(await page.getByLabel('Giá bán (VND) *').inputValue(), '');
  assert.equal(await page.getByLabel('Danh mục sản phẩm').inputValue(), '1');
  assert.equal(await page.getByLabel('Thương hiệu sản phẩm').inputValue(), '');
  assert.equal(await page.getByLabel('Giá trị thuộc tính MATERIAL').inputValue(), '');
  assert.equal(await page.getByRole('region', { name: 'Ảnh và gallery' }).getByRole('img').count(), 0);
  await page.getByRole('button', { name: 'Chọn sản phẩm cha', exact: true }).click();
  await page.getByRole('button', { name: 'Trang cha sau', exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Trang cha sau', exact: true }).isEnabled(), true);
  await Promise.all([
    page.waitForResponse((response) => response.url().includes('root_only=true') && new URL(response.url()).searchParams.get('page') === '2'),
    page.getByRole('button', { name: 'Trang cha sau', exact: true }).click(),
  ]);
  assert.ok(requests.some((request) => request.query.root_only === 'true' && request.query.page === '2'));
  await page.getByRole('button', { name: 'Đóng form', exact: true }).click();

  // Invalid files cannot create a Product; selected image order controls the upload order.
  await prepareCreate('IMAGE-ORDER');
  const png = Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]);
  await page.getByLabel('Chọn ảnh sản phẩm mới', { exact: true }).setInputFiles(Array.from({ length: 11 }, (_, i) => ({ name: 'too-many-' + i + '.png', mimeType: 'image/png', buffer: png })));
  const beforeFiles = createRequests().length;
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.getByText('Mỗi lần tải tối đa 10 ảnh.', { exact: false }).waitFor();
  assert.equal(createRequests().length, beforeFiles);
  await page.getByRole('button', { name: 'Bỏ tất cả ảnh', exact: true }).click();
  assert.equal(await page.getByText('Mỗi lần tải tối đa 10 ảnh.', { exact: false }).count(), 0, 'file errors clear when the selection is fixed');
  await page.getByLabel('Chọn ảnh sản phẩm mới', { exact: true }).setInputFiles([{ name: 'shirt.png', mimeType: 'image/png', buffer: png }, { name: 'retry-shirt.png', mimeType: 'image/png', buffer: png }]);
  await page.getByRole('button', { name: 'Đưa ảnh 2 lên trước', exact: true }).click();
  assert.equal(await page.getByRole('region', { name: 'Ảnh và gallery' }).getByRole('img').first().getAttribute('alt'), 'retry-shirt.png');
  await page.getByRole('button', { name: 'Bỏ ảnh shirt.png', exact: true }).click();
  await page.getByLabel('Chọn ảnh sản phẩm mới', { exact: true }).setInputFiles({ name: 'shirt.png', mimeType: 'image/png', buffer: png });
  await submitNew('Lưu nháp');
  const uploaded = products.get(nextProductId - 1).images;
  assert.equal(uploaded.length, 2);
  assert.ok(uploaded[0].image_url.endsWith('retry-shirt.png'));
  assert.equal(uploaded[0].sort_order, 0);
  assert.equal(Object.hasOwn(uploaded[0], 'is_primary'), false);
  assert.equal(uploaded[1].sort_order, 1);

  // Pending image retry does not depend on an in-flight metadata request or call Create again.
  await prepareCreate('RETRY-DURING-META', true);
  const retryMetadata = new Promise((resolve) => { notifyMetaStarted = resolve; });
  holdNextMeta = true;
  await page.getByRole('button', { name: 'Tải lại thuộc tính và danh mục', exact: true }).click();
  await retryMetadata;
  failNextUpload = true;
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.getByText('Chỉ còn bước tải ảnh', { exact: false }).waitFor();
  const retryPosts = createRequests().length;
  assert.equal(await page.getByRole('button', { name: 'Thử tải ảnh lại', exact: true }).isEnabled(), true);
  await page.getByRole('button', { name: 'Thử tải ảnh lại', exact: true }).click();
  await page.getByText('Sản phẩm #' + (nextProductId - 1) + ' đã được tạo.', { exact: true }).waitFor();
  assert.equal(createRequests().length, retryPosts);
  const retryMetaReleased = page.waitForResponse((response) => response.url().endsWith('/admin/catalog/meta'));
  releaseMeta();
  await retryMetaReleased;

  // Upload may commit while its response is lost. Finishing preserves those images and sends no new upload.
  await prepareCreate('UPLOAD-RESPONSE-LOST', true);
  loseNextUploadResponse = true;
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.getByText('Chỉ còn bước tải ảnh', { exact: false }).waitFor();
  const committedUploadId = nextProductId - 1;
  assert.equal(products.get(committedUploadId).images.length, 1);
  const uploadsBeforeFinish = requests.filter((request) => request.method === 'POST' && request.path === '/admin/products/' + committedUploadId + '/images').length;
  const createsBeforeFinish = createRequests().length;
  await page.getByRole('button', { name: 'Hoàn tất, không tải thêm ảnh', exact: true }).click();
  await page.getByRole('heading', { name: 'Thông tin sản phẩm mới', exact: true }).waitFor({ state: 'detached' });
  assert.equal(createRequests().length, createsBeforeFinish);
  assert.equal(requests.filter((request) => request.method === 'POST' && request.path === '/admin/products/' + committedUploadId + '/images').length, uploadsBeforeFinish);
  assert.equal(products.get(committedUploadId).images.length, 1);

  // A lost Create response must not be treated as a definite failure or silently resubmitted.
  await prepareCreate('CREATE-RESPONSE-LOST');
  loseNextCreateResponse = true;
  const lostPosts = createRequests().length;
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page.getByText('Chưa xác nhận được kết quả tạo sản phẩm.', { exact: false }).waitFor();
  assert.equal(createRequests().length, lostPosts + 1);
  assert.equal(await page.getByRole('button', { name: 'Lưu nháp', exact: true }).isDisabled(), true);
  assert.equal([...products.values()].filter((product) => product.sku === 'CREATE-RESPONSE-LOST').length, 1);
  await page.getByRole('button', { name: 'Kiểm tra sản phẩm theo SKU', exact: true }).click();
  await page.getByRole('link', { name: 'Mở sản phẩm CREATE-RESPONSE-LOST', exact: true }).waitFor();
  assert.equal(createRequests().length, lostPosts + 1);
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Đóng form', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await prepareCreate('MOBILE-CREATE');
  const mobileNav = sections.getByRole('link', { name: 'Giá và tồn kho', exact: true });
  await mobileNav.focus();
  await mobileNav.press('Enter');
  await page.waitForFunction(() => document.activeElement?.id === 'create-product-pricing');
  await page.waitForFunction(() => {
    const sectionNav = document.querySelector('.product-create-nav')?.getBoundingClientRect();
    const header = document.querySelector('.admin-ui > div > header')?.getBoundingClientRect();
    return Boolean(sectionNav && header && sectionNav.top >= header.bottom - 1);
  });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'Create form fits mobile viewport');
  await mkdir('.browser-evidence', { recursive: true });
  await page.screenshot({ path: '.browser-evidence/admin-product-create-mobile.png', fullPage: true });
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Đóng form', exact: true }).click();
  profile = {
    ...profile,
    roles: [{ ...profile.roles[0], code: 'ADMIN' }],
    permissions: [
      { id: 1, code: 'CATALOG_READ', name: 'Xem sản phẩm' },
      { id: 2, code: 'CATALOG_WRITE', name: 'Quản lý sản phẩm' },
    ],
  };
  await page.goto('http://localhost:5182/admin/products/new');
  await page.getByText('Cần quyền xem và ghi kho để nhập tồn đầu kỳ.', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Số lượng tồn đầu kỳ').count(), 0);
  assert.deepEqual(pageErrors, [], 'no uncaught runtime errors');
  process.stdout.write('Đã kiểm tra quản lý sản phẩm trên trình duyệt\n');
  }
} catch (failure) {
  console.error(await page.locator('body').innerText());
  throw failure;
} finally {
  await browser.close();
  await server.close();
}
