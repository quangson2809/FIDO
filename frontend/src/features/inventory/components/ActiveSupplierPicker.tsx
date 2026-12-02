import { Label } from '../../../shared/ui/label';
import { Input } from '../../../shared/ui/input';
import { NativeSelect } from '../../../shared/ui/native-select';
import { PaginationControls } from '../../../shared/components/PaginationControls';
import { QueryFeedback } from '../../../shared/components/QueryFeedback';
import type { useActiveSuppliers } from '../hooks/useActiveSuppliers';

export function ActiveSupplierPicker({
  query,
  value,
  onChange,
  disabled,
  id,
  error,
}: {
  query: ReturnType<typeof useActiveSuppliers>;
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  id?: string;
  error?: string;
}) {
  const suppliers = query.data?.data ?? [];
  const errorId = id && error ? id + '-error' : undefined;
  return (
    <div className="space-y-2">
      <Label className="block space-y-1 text-sm">
        <span className="block text-xs font-semibold">Tìm nhà cung cấp</span>
        <Input
          variant="plain"
          disabled={disabled}
          value={query.search}
          onChange={(event) => query.setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              query.reload();
            }
          }}
          placeholder="Tên hoặc mã nhà cung cấp"
          className="w-full"
        />
      </Label>
      <Label className="block space-y-1 text-sm">
        <span className="block text-xs font-semibold">Chọn nhà cung cấp</span>
        <NativeSelect
          variant="plain"
          id={id}
          aria-label="Chọn nhà cung cấp"
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          required
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full"
        >
          <option value="">Chọn nhà cung cấp</option>
          {value && !suppliers.some((supplier) => String(supplier.supplier_id) === value) && (
            <option value={value}>Nhà cung cấp #{value} (đang chọn)</option>
          )}
          {suppliers.map((supplier) => (
            <option key={supplier.supplier_id} value={supplier.supplier_id}>
              {supplier.code} · {supplier.name}
            </option>
          ))}
        </NativeSelect>
      </Label>
      {error && (
        <p id={errorId} className="text-xs text-red-700">
          {error}
        </p>
      )}
      <QueryFeedback
        loading={query.loading}
        error={query.error}
        empty={query.data?.meta.total === 0}
        filtered={Boolean(query.search.trim())}
        onRetry={query.reload}
      />
      <PaginationControls
        meta={query.data?.meta}
        loading={query.loading || disabled}
        onPage={query.setPage}
      />
    </div>
  );
}
