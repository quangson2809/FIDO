import type { ApiListResponse, ApiResponse } from '../../../shared/api/types';
import { apiClient } from '../../../shared/api/apiClient';
import { sortProductImages } from '../model/productImageOrder';
import { resolveImageUrl } from '../../../shared/utils/imageUrl';
import type {
  CatalogMetaDto,
  CatalogProductPage,
  CatalogProductQuery,
  CatalogProductView,
  CatalogService,
  ProductDetailDto,
  ProductSummaryDto,
} from '../types';

const imageOrEmpty = (value?: string | null): string => resolveImageUrl(value) ?? '';

const summaryToView = (product: ProductSummaryDto): CatalogProductView => ({
  matchedProductId: product.matched_product_id,
  matchedSku: product.matched_sku,
  id: String(product.product_id),
  product_id: product.product_id,
  sku: product.sku,
  name: product.name ?? product.sku,
  category: product.category?.name ?? '',
  brand: product.brand?.name ?? '',
  selling_price: product.selling_price,
  status: product.status,
  imageUrl: imageOrEmpty(product.thumbnail),
  slug: product.slug,
});

const normalizeGallery = (images: ProductDetailDto['images']) =>
  sortProductImages(images).map((image) => ({
    ...image,
    image_url: resolveImageUrl(image.image_url) ?? image.image_url,
  }));

const normalizeDetailImages = (product: ProductDetailDto): ProductDetailDto => ({
  ...product,
  images: normalizeGallery(product.images),
  family: {
    ...product.family,
    members: product.family.members.map((member) => ({
      ...member,
      images: normalizeGallery(member.images),
    })),
  },
});

const loadProductPage = async (query: CatalogProductQuery = {}): Promise<CatalogProductPage> => {
  const response = await apiClient.get<ApiListResponse<ProductSummaryDto>>('/catalog/products', {
    params: query,
  });

  return {
    items: response.data.map(summaryToView),
    meta: response.meta,
  };
};

export const catalogService: CatalogService = {
  listProducts: loadProductPage,
  async getProductDetail(productId) {
    const response = await apiClient.get<ApiResponse<ProductDetailDto>>(
      `/catalog/products/${productId}`,
    );
    return normalizeDetailImages(response.data);
  },
  async getMeta() {
    const response = await apiClient.get<ApiResponse<CatalogMetaDto>>('/catalog/meta');
    return response.data;
  },
};
