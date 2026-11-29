import { ProductAttributeFields } from '../src/features/catalog/components/admin/ProductAttributeFields';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { StorefrontHeader } from '../src/app/layouts/storefront/StorefrontHeader';
import { AdminLayout } from '../src/app/layouts/admin/AdminLayout';
import { VoucherForm } from '../src/features/promotion/components/VoucherForm';
import type { VoucherDetail } from '../src/features/promotion/types';
import { ProductPurchasePanel } from '../src/features/catalog/components/storefront/ProductDetailSections';
import { ProductLongDescription } from '../src/features/catalog/components/storefront/ProductLongDescription';
import { ProductSummaryCard } from '../src/features/catalog/components/storefront/ProductSummaryCard';
import {
  BenefitCardIllustration,
  CategoryCardIllustration,
} from '../src/features/home/components/HomeCardIllustrations';
import { resolveCategoryArtwork } from '../src/features/home/model/categoryArtwork';
import { HomePage } from '../src/features/home/pages/HomePage';
import { AdminProductInfoSection } from '../src/features/catalog/components/admin/AdminProductDetailSections';
import {
  AuthSessionContext,
  type AuthSessionContextValue,
} from '../src/features/auth/session/sessionContext';
import { CartContext, type CartContextValue } from '../src/features/cart/context/cartContext';
import { ToastProvider } from '../src/shared/components/toast/ToastProvider';
import type { MeDto } from '../src/features/auth/types';
import type { AdminProductDetailDto, ProductDetailDto } from '../src/features/catalog/types';

const noOp = () => undefined;
const summaryHtml = renderToStaticMarkup(
  <ProductSummaryCard
    product={{
      id: '37',
      product_id: 37,
      sku: 'FIDO-PANTS-37',
      name: 'Sản phẩm thật từ catalog',
      category: 'Quần',
      brand: 'FIDO',
      selling_price: 890000,
      status: 'ACTIVE',
      imageUrl: '/managed-product.jpg',
      slug: 'san-pham-that-tu-catalog',
    }}
    onOpenProduct={noOp}
  />,
);
assert.match(summaryHtml, /Sản phẩm thật từ catalog/);
assert.match(summaryHtml, /890\.000 đ/);
assert.doesNotMatch(summaryHtml, /\bACTIVE\b|\bDRAFT\b|\bINACTIVE\b/);
assert.match(summaryHtml, /aria-haspopup="dialog"/);
assert.doesNotMatch(summaryHtml, /HÀNG MỚI|WOOL BLEND|Yêu thích|Giá cơ bản<\/|>Xem chi tiết</);
const asyncNoOp = async () => undefined;

const profile: MeDto = {
  account: {
    id: 1,
    full_name: 'Catalog Test Account',
    phone: '0900000000',
    email: 'catalog@fido.local',
    status: 'ACTIVE',
    created_at: '2026-10-07T00:00:00Z',
    updated_at: '2026-10-07T00:00:00Z',
  },
  addresses: [],
  roles: [
    {
      role_id: 2,
      code: 'ADMIN',
      name: 'Admin',
      description: null,
    },
  ],
  permissions: [
    { permission_id: 1, code: 'CATALOG_READ', name: 'Catalog read' },
    { permission_id: 2, code: 'CATALOG_WRITE', name: 'Catalog write' },
  ],
};

const authValue: AuthSessionContextValue = {
  status: 'authenticated',
  sessionError: null,
  profile,
  isAuthenticated: true,
  isAdmin: true,
  permissionCodes: profile.permissions.map((permission) => permission.code),
  login: async () => profile,
  logout: noOp,
  refreshProfile: async () => profile,
};

const cartValue: CartContextValue = {
  isCartOpen: false,
  setIsCartOpen: noOp,
  cartItems: [
    {
      id: '1',
      name: 'FIDO Tee',
      productId: 1,
      sku: 'FIDO-TEE',
      price: 199000,
      lineTotal: 398000,
      availableQuantity: 8,
      imageUrl: '',
      quantity: 2,
    },
  ],
  cartSubtotal: 398000,
  cartRevision: 1,
  isCartBusy: false,
  cartLoading: false,
  cartError: null,
  withCartLock: async (operation) => operation(),
  synchronizePurchasedCart: asyncNoOp,
  refreshCart: asyncNoOp,
  addToCart: noOp,
  removeFromCart: noOp,
  updateCartQuantity: noOp,
  changeCartQuantity: noOp,
};

const renderWithShell = (node: React.ReactNode, initialEntry = '/') =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthSessionContext.Provider value={authValue}>
        <ToastProvider>
          <CartContext.Provider value={cartValue}>{node}</CartContext.Provider>
        </ToastProvider>
      </AuthSessionContext.Provider>
    </MemoryRouter>,
  );

const headerHtml = renderWithShell(<StorefrontHeader />);
assert.match(headerHtml, /FIDO/);
assert.match(headerHtml, /Giỏ hàng/);
assert.match(headerHtml, /Tài khoản/);
assert.doesNotMatch(headerHtml, /Đăng nhập để dùng giỏ hàng/);
const guestHeaderHtml = renderToStaticMarkup(
  <MemoryRouter>
    <AuthSessionContext.Provider value={{ ...authValue, isAuthenticated: false }}>
      <ToastProvider>
        <CartContext.Provider value={cartValue}>
          <StorefrontHeader />
        </CartContext.Provider>
      </ToastProvider>
    </AuthSessionContext.Provider>
  </MemoryRouter>,
);
assert.match(guestHeaderHtml, /Đăng nhập để dùng giỏ hàng/);

const adminHtml = renderWithShell(
  <Routes>
    <Route path="/admin" element={<AdminLayout />}>
      <Route path="products" element={<div>Nested admin content</div>} />
    </Route>
  </Routes>,
  '/admin/products',
);
assert.match(adminHtml, /Sản phẩm/);
assert.match(adminHtml, /Nested admin content/);
assert.doesNotMatch(adminHtml, />Tồn kho</);
assert.doesNotMatch(adminHtml, />Vai trò &amp; quyền</);

const voucherAllHtml = renderToStaticMarkup(
  <VoucherForm voucher={null} canWrite onClose={noOp} onSaved={noOp} />,
);
assert.match(voucherAllHtml, /bản nháp/);
assert.doesNotMatch(voucherAllHtml, /Phạm vi|Lượt mỗi khách hàng/);
const voucher: VoucherDetail = {
  id: 30,
  code: 'WELCOME10',
  discount_type: 'PERCENT',
  discount_value: 1250,
  maximum_discount: null,
  minimum_order_value: 400000,
  starts_at: null,
  ends_at: null,
  usage_limit: 10,
  usage_count: 2,
  status: 'ACTIVE',
};
const voucherHtml = renderToStaticMarkup(
  <VoucherForm voucher={voucher} canWrite onClose={noOp} onSaved={noOp} />,
);
assert.match(voucherHtml, /value="12.5"/);
assert.match(voucherHtml, /Đã sử dụng: 2 lượt/);
assert.match(voucherHtml, /Giảm tối đa/);
assert.match(voucherHtml, /value="INACTIVE"/);
assert.doesNotMatch(voucherHtml, /value="DRAFT"/);

const product: ProductDetailDto = {
  product_id: 1,
  parent_product_id: null,
  sku: 'FIDO-TEE',
  name: 'FIDO Essential Tee',
  slug: 'fido-essential-tee',
  description: 'Áo thun cơ bản.',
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
  images: [],
  created_at: '2026-10-07T00:00:00Z',
  updated_at: '2026-10-07T00:00:00Z',
  family: {
    root_product_id: 1,
    members: [
      {
        product_id: 1,
        parent_product_id: null,
        sku: 'FIDO-TEE',
        name: 'FIDO Essential Tee',
        selling_price: 199000,
        status: 'ACTIVE',
        images: [],
        attribute_values: [],
        available_quantity: 8,
        purchasable: true,
      },
    ],
  },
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
};

const { familyAttributes, matchingFamilyMembers, memberIsPurchasable } =
  await import('../src/features/catalog/model/productFamilySelection');
const familyMembers = [
  {
    ...product.family.members[0],
    product_id: 2,
    attribute_values: [
      {
        attribute_id: 9,
        attribute_code: 'COLOR',
        attribute_name: 'Màu',
        attribute_value_id: 51,
        value: 'BLACK',
        label: 'Đen',
      },
      {
        attribute_id: 10,
        attribute_code: 'SIZE',
        attribute_name: 'Kích thước',
        attribute_value_id: 61,
        value: 'M',
        label: 'M',
      },
    ],
  },
  {
    ...product.family.members[0],
    product_id: 3,
    attribute_values: [
      {
        attribute_id: 9,
        attribute_code: 'COLOR',
        attribute_name: 'Màu',
        attribute_value_id: 52,
        value: 'WHITE',
        label: 'Trắng',
      },
      {
        attribute_id: 10,
        attribute_code: 'SIZE',
        attribute_name: 'Kích thước',
        attribute_value_id: 62,
        value: 'L',
        label: 'L',
      },
    ],
  },
];
assert.deepEqual(
  matchingFamilyMembers(familyMembers, { 9: 51, 10: 61 }).map((v) => v.product_id),
  [2],
);
assert.deepEqual(matchingFamilyMembers(familyMembers, { 9: 51, 10: 62 }), []);
assert.equal(
  familyAttributes(familyMembers).find((axis) => axis.attribute_id === 9)?.options.length,
  2,
);
const stockMembers = [
  { ...familyMembers[0], available_quantity: 0, purchasable: false },
  { ...familyMembers[1], available_quantity: 4, purchasable: true },
];
assert.deepEqual(
  matchingFamilyMembers(stockMembers, { 9: 51, 10: 61 }).filter(memberIsPurchasable),
  [],
);
assert.deepEqual(
  matchingFamilyMembers(stockMembers, { 9: 52, 10: 62 })
    .filter(memberIsPurchasable)
    .map((m) => m.product_id),
  [3],
);
assert.equal(memberIsPurchasable(stockMembers[0]), false);
assert.equal(stockMembers[1].available_quantity, 4);
assert.equal(
  familyAttributes(stockMembers).find((axis) => axis.attribute_id === 9)?.options.length,
  2,
);

const purchasePanelHtml = renderToStaticMarkup(
  <ProductPurchasePanel
    product={product}
    quantity={1}
    onQuantityChange={noOp}
    onAddToCart={noOp}
    availableQuantity={8}
    purchasable
  />,
);
assert.match(purchasePanelHtml, /FIDO Essential Tee/);
assert.match(purchasePanelHtml, /199\.000₫/);
assert.match(purchasePanelHtml, /Thêm vào giỏ hàng/);
assert.doesNotMatch(
  purchasePanelHtml,
  /Chất liệu|Cotton/,
  'descriptive Attributes appear in the separate sản phẩm specs grid',
);
assert.match(purchasePanelHtml, /Còn 8 sản phẩm/);
const soldOutPanel = renderToStaticMarkup(
  <ProductPurchasePanel
    product={product}
    quantity={1}
    onQuantityChange={noOp}
    onAddToCart={noOp}
    availableQuantity={0}
    purchasable={false}
  />,
);
assert.match(soldOutPanel, /Hết hàng/);
assert.match(soldOutPanel, /disabled/);
const richDescriptionHtml = renderToStaticMarkup(
  <ProductLongDescription
    description={
      '<h3>Chi tiết sản phẩm</h3><p>Vải jeans</p>' +
      '<script>alert(1)</script><img src="javascript:alert(1)">'
    }
  />,
);
assert.match(richDescriptionHtml, /Chi tiết sản phẩm/);
assert.doesNotMatch(richDescriptionHtml, /<script|javascript:|alert\(1\)/i);

const adminProduct: AdminProductDetailDto = {
  ...product,
  category_id: product.category?.category_id ?? null,
  brand_id: null,
  cost_price: null,
  child_product_ids: [],
  parent_product: null,
  children: [],
};
const readOnlyProductInfoHtml = renderToStaticMarkup(
  <AdminProductInfoSection
    product={adminProduct}
    editing={false}
    busy={false}
    canWrite={false}
    name={adminProduct.name ?? ''}
    sku={adminProduct.sku}
    slug={adminProduct.slug ?? ''}
    description={adminProduct.description ?? ''}
    sellingPrice={String(adminProduct.selling_price)}
    costPrice=""
    status={adminProduct.status}
    onEditingChange={noOp}
    onNameChange={noOp}
    onSkuChange={noOp}
    onSlugChange={noOp}
    onDescriptionChange={noOp}
    onSellingPriceChange={noOp}
    onCostPriceChange={noOp}
    onStatusChange={noOp}
    onSave={noOp}
    onCancel={noOp}
  />,
);
assert.doesNotMatch(readOnlyProductInfoHtml, /Chỉnh sửa/);

const inactiveProductPanelHtml = renderToStaticMarkup(
  <ProductPurchasePanel
    product={{ ...product, status: 'INACTIVE' }}
    quantity={1}
    onQuantityChange={noOp}
    onAddToCart={noOp}
    availableQuantity={8}
    purchasable
  />,
);
assert.match(inactiveProductPanelHtml, /Sản phẩm hiện chưa khả dụng để mua/);
assert.match(inactiveProductPanelHtml, /Không khả dụng/);
assert.doesNotMatch(inactiveProductPanelHtml, /\bINACTIVE\b|kho vận hành/);
assert.doesNotMatch(inactiveProductPanelHtml, />Thêm vào giỏ hàng</);

for (const [name, expected] of [
  ['Áo sơ mi', 'tops'],
  ['Quần jeans', 'bottoms'],
  ['Váy', 'dresses'],
  ['ĐẦM DỰ TIỆC', 'dresses'],
  ['Phụ kiện', 'accessories'],
  ['Giày thể thao', 'shoes'],
  ['Thời trang nam', 'menswear'],
  ['Thời trang nữ', 'womenswear'],
  ['Bộ sưu tập mới', 'essentials'],
] as const) {
  assert.equal(resolveCategoryArtwork(name), expected);
  const card = renderToStaticMarkup(<CategoryCardIllustration name={name} />);
  assert.match(card, new RegExp(`data-artwork="${expected}"`));
  assert.match(card, /aria-hidden="true"/);
}
for (const kind of ['categories', 'fit', 'details', 'cod'] as const) {
  const art = renderToStaticMarkup(<BenefitCardIllustration kind={kind} />);
  assert.match(art, new RegExp(`data-benefit-artwork="${kind}"`));
  assert.match(art, /aria-hidden="true"/);
}
const homeHtml = renderWithShell(<HomePage />);
assert.match(homeHtml, /data-benefit-artwork="cod"/);
assert.match(homeHtml, /thanh toán khi nhận hàng/i);
assert.match(homeHtml, /images\/about\/palette.svg/);
assert.match(homeHtml, /không phải hình ảnh sản phẩm đang bán/);
process.stdout.write('Đã kiểm tra kết xuất hình minh họa trang chủ\\n');

process.stdout.write('Đã kiểm tra kết xuất frontend\n');

// Admin query/permission states are distinct and actionable even without data.
const { QueryFeedback } = await import('../src/shared/components/QueryFeedback');
const { PaginationControls: Pagination } =
  await import('../src/shared/components/PaginationControls');
const { ApiClientError } = await import('../src/shared/api/apiError');
assert.match(renderToStaticMarkup(<QueryFeedback loading />), /role="status"/);
assert.match(renderToStaticMarkup(<QueryFeedback empty />), /Chưa có dữ liệu/);
assert.match(renderToStaticMarkup(<QueryFeedback empty filtered />), /Không có kết quả phù hợp/);
const forbiddenHtml = renderToStaticMarkup(
  <QueryFeedback error={new ApiClientError('Forbidden', 403)} onRetry={noOp} />,
);
assert.match(forbiddenHtml, /không có quyền/);
assert.match(forbiddenHtml, /Thử lại/);
const paginationHtml = renderToStaticMarkup(
  <Pagination meta={{ page: 1, page_size: 20, total: 25, total_pages: 2 }} onPage={noOp} />,
);
assert.match(paginationHtml, /25 kết quả/);
assert.match(paginationHtml, /disabled=""/);
const forbiddenAdmin = renderWithShell(
  <Routes>
    <Route path="/admin" element={<AdminLayout />}>
      <Route path="inventory" element={<div>Protected inventory content</div>} />
    </Route>
  </Routes>,
  '/admin/inventory',
);
assert.match(forbiddenAdmin, /Không có quyền truy cập/);
assert.doesNotMatch(forbiddenAdmin, /Protected inventory content/);

import { SalesSection, ProductsSection } from '../src/features/report/components/ReportSections';
const zeroSales = renderToStaticMarkup(
  <SalesSection
    report={{
      from: '2026-01-01',
      to: '2026-01-01',
      granularity: 'DAY',
      timezone: 'Asia/Ho_Chi_Minh',
      points: [
        { period_start: '2026-01-01', completed_sales: 0, returned_adjustment: 0, net_sales: 0 },
      ],
    }}
  />,
);
assert.match(zeroSales, /Chưa có doanh số/);
assert.match(zeroSales, /Bảng doanh số chính xác/);
assert.match(zeroSales, /0₫/);
const ranked = {
  from: '2026-01-01',
  to: '2026-01-01',
  items: [
    {
      product_id: 8,
      product_name: 'Historical product',
      thumbnail: null,
      completed_units: 2,
      returned_units: 2,
      net_units: 0,
    },
  ],
};
const forbiddenProductLink = renderToStaticMarkup(
  <MemoryRouter>
    <ProductsSection report={ranked} canReadCatalog={false} />
  </MemoryRouter>,
);
assert.doesNotMatch(forbiddenProductLink, /href=/);
assert.match(forbiddenProductLink, /Historical product/);
const allowedProductLink = renderToStaticMarkup(
  <MemoryRouter>
    <ProductsSection report={ranked} canReadCatalog />
  </MemoryRouter>,
);
assert.match(allowedProductLink, /href="\/admin\/products\/8"/);

import { AboutPage } from '../src/features/content/pages/AboutPage';
import { StorefrontFooter } from '../src/app/layouts/storefront/StorefrontFooter';
const aboutHtml = renderWithShell(<AboutPage />, '/about');
assert.equal((aboutHtml.match(/<h1 /g) ?? []).length, 1);
for (const text of [
  'Câu chuyện FIDO',
  'FIT',
  'INNOVATE',
  'DEVOTE',
  'OPEN',
  'Khám phá sản phẩm',
  'Mua sắm ngay',
  'Xem chính sách',
])
  assert.ok(aboutHtml.includes(text));
assert.match(aboutHtml, /href="\/products"/);
assert.match(aboutHtml, /href="\/policies"/);
assert.match(aboutHtml, /loading="lazy"/);
assert.match(
  renderWithShell(<StorefrontHeader />, '/about'),
  /<a[^>]*aria-current="page"[^>]*href="\/about"/,
);
assert.match(renderWithShell(<StorefrontFooter />), /href="\/about"/);
console.log('Đã kiểm tra kết xuất và điều hướng trang giới thiệu');

const footerHtml = renderWithShell(<StorefrontFooter />);
assert.match(footerHtml, /Chăm sóc khách hàng/);
assert.doesNotMatch(footerHtml, /Chưa cập nhật|Đăng nhập \/ đăng ký/);
if (!import.meta.env.VITE_SUPPORT_EMAIL) assert.doesNotMatch(footerHtml, /mailto:/);
if (!import.meta.env.VITE_SUPPORT_HOTLINE) assert.doesNotMatch(footerHtml, /tel:/);

const orderedAttributeMarkup = renderToStaticMarkup(
  <ProductAttributeFields
    attributes={[
      { id: 9, code: 'LAST', name: 'Last', is_required: false, sort_order: 2, options: [] },
      { id: 3, code: 'SECOND', name: 'Second', is_required: false, sort_order: 0, options: [] },
      {
        id: 2,
        code: 'FIRST',
        name: 'First',
        is_required: true,
        sort_order: 0,
        options: [
          { id: 23, attribute_id: 2, value: 'C', label: 'Third option', sort_order: 1 },
          { id: 22, attribute_id: 2, value: 'B', label: 'Second option', sort_order: 0 },
          { id: 21, attribute_id: 2, value: 'A', label: 'First option', sort_order: 0 },
        ],
      },
    ]}
    draft={{ '2': '29' }}
    status="ACTIVE"
    onChange={() => undefined}
  />,
);
assert.ok(
  orderedAttributeMarkup.indexOf('First ·') < orderedAttributeMarkup.indexOf('Second</span>'),
);
assert.ok(
  orderedAttributeMarkup.indexOf('Second</span>') < orderedAttributeMarkup.indexOf('Last</span>'),
);
assert.ok(
  orderedAttributeMarkup.indexOf('First option') < orderedAttributeMarkup.indexOf('Second option'),
);
assert.ok(
  orderedAttributeMarkup.indexOf('Second option') < orderedAttributeMarkup.indexOf('Third option'),
);
assert.ok(orderedAttributeMarkup.includes('Giá trị đã lưu #29'));
assert.match(orderedAttributeMarkup, /<option(?=[^>]*value="29")(?=[^>]*selected="")[^>]*>/);
console.log('Đã kiểm tra thứ tự thuộc tính và hiển thị giá trị đã lưu nhưng không còn khả dụng');
