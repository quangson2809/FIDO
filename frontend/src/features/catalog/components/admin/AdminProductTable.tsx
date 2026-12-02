import { Button } from '../../../../shared/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../../../shared/ui/table';
import type { AdminProductSummaryDto, CatalogMetaDto } from '../../types';
import { resolveImageUrl } from '../../../../shared/utils/imageUrl';
import { ProductStatusBadge } from './ProductStatusBadge';

export function AdminProductTable({
  products,
  meta,
  onOpen,
  onEdit,
}: {
  products: readonly AdminProductSummaryDto[];
  meta: CatalogMetaDto | null;
  onOpen: (id: number) => void;
  onEdit?: (id: number) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#E2E5DE] bg-white">
      <Table className="w-full">
        <TableHeader>
          <TableRow>
            <TableHead>Sản phẩm / SKU</TableHead>
            <TableHead>Danh mục / Thương hiệu</TableHead>
            <TableHead>Sản phẩm cha</TableHead>
            <TableHead>Giá bán</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead aria-label="Thao tác" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const image = resolveImageUrl(product.thumbnail);
            return (
              <TableRow key={product.product_id}>
                <TableCell>
                  <div className="flex min-w-52 items-center gap-3">
                    {image ? (
                      <img src={image} alt="" className="h-14 w-11 rounded object-cover" />
                    ) : (
                      <div aria-hidden="true" className="h-14 w-11 rounded bg-[#F1F3ED]" />
                    )}
                    <div className="min-w-0">
                      <strong className="block break-words">{product.name ?? product.sku}</strong>
                      <p className="mt-1 font-mono text-xs text-[#606863]">{product.sku}</p>
                      <p className="text-xs text-[#606863]">Sản phẩm #{product.product_id}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {meta?.categories.find((category) => category.category_id === product.category_id)
                    ?.name ?? (product.category_id === null ? '—' : '#' + product.category_id)}
                  <p className="text-xs text-[#606863]">
                    {meta?.brands.find((brand) => brand.brand_id === product.brand_id)?.name ??
                      (product.brand_id === null ? '—' : '#' + product.brand_id)}
                  </p>
                </TableCell>
                <TableCell className="whitespace-nowrap text-sm">
                  {product.parent_product_id === null ? 'Độc lập' : '#' + product.parent_product_id}
                </TableCell>
                <TableCell className="whitespace-nowrap font-semibold">
                  {product.selling_price.toLocaleString('vi-VN')}₫
                  <p className="mt-1 text-xs font-normal text-[#606863]">
                    Giá vốn:{' '}
                    {product.cost_price === null
                      ? '—'
                      : product.cost_price.toLocaleString('vi-VN') + '₫'}
                  </p>
                </TableCell>
                <TableCell>
                  <ProductStatusBadge status={product.status} />
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      type="button"

                      onClick={() => onOpen(product.product_id)}
                    >
                      Chi tiết
                    </Button>
                    {onEdit && (
                      <Button
                        variant="secondary"
                        type="button"

                        onClick={() => onEdit(product.product_id)}
                      >
                        Sửa
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
