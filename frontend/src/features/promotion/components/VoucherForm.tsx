import { useVoucherForm } from '@/features/promotion/hooks/useVoucherForm';
import { Modal } from '../../../shared/components/DialogPanels';
import { Button } from '../../../shared/ui/button';
import { Input } from '../../../shared/ui/input';
import { Label } from '../../../shared/ui/label';
import { NativeSelect } from '../../../shared/ui/native-select';
import { voucherStatusLabel, voucherStatusOptions } from '../model/voucherFormModel';
import type { VoucherDetail } from '../types';

const localTime = (value: string | null): string => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function VoucherForm({
  voucher,
  canWrite,
  onClose,
  onSaved,
}: {
  voucher: VoucherDetail | null;
  canWrite: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { form, setForm, status, setStatus, busy, error, field, save } = useVoucherForm({
    voucher,
    canWrite,
    onSaved,
  });
  return (
    <Modal
      title={voucher ? `Mã giảm giá ${voucher.code}` : 'Tạo mã giảm giá'}
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm">
          {voucher
            ? `Đã sử dụng: ${voucher.usage_count} lượt.`
            : 'Mã giảm giá mới được lưu ở trạng thái bản nháp. Mở lại để kích hoạt.'}
        </p>
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <fieldset
          disabled={busy || !canWrite || (voucher != null && voucher.status !== 'DRAFT')}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Label>
            Mã giảm giá
            <Input
              required
              maxLength={80}
              value={form.code}
              onChange={(event) => field('code', event.target.value)}
            />
          </Label>
          <Label>
            Loại giảm
            <NativeSelect
              value={form.discount_type}
              onChange={(event) => {
                const value = event.target.value;
                if (value === 'FIXED' || value === 'PERCENT')
                  setForm((current) => ({ ...current, discount_type: value, discount_value: 0 }));
              }}
            >
              <option value="FIXED">Số tiền</option>
              <option value="PERCENT">Phần trăm</option>
            </NativeSelect>
          </Label>
          <Label>
            {form.discount_type === 'PERCENT' ? 'Giá trị giảm (%)' : 'Giá trị giảm (VND)'}
            <Input
              type="number"
              required
              min={form.discount_type === 'PERCENT' ? '0.01' : '1'}
              step={form.discount_type === 'PERCENT' ? '0.01' : '1'}
              max={form.discount_type === 'PERCENT' ? 100 : undefined}
              value={
                form.discount_type === 'PERCENT' ? form.discount_value / 100 : form.discount_value
              }
              onChange={(event) =>
                field(
                  'discount_value',
                  form.discount_type === 'PERCENT'
                    ? Math.round(Number(event.target.value) * 100)
                    : Number(event.target.value),
                )
              }
            />
          </Label>
          <Label>
            Giảm tối đa (VND, trống = không giới hạn)
            <Input
              type="number"
              min="0"
              step="1"
              value={form.maximum_discount ?? ''}
              onChange={(event) =>
                field('maximum_discount', event.target.value ? Number(event.target.value) : null)
              }
            />
          </Label>
          <Label>
            Giá trị đơn hàng tối thiểu (VND)
            <Input
              type="number"
              required
              min="0"
              step="1"
              value={form.minimum_order_value}
              onChange={(event) => field('minimum_order_value', Number(event.target.value))}
            />
          </Label>
          <Label>
            Tổng lượt (trống = không giới hạn)
            <Input
              type="number"
              min={Math.max(1, voucher?.usage_count ?? 0)}
              step="1"
              value={form.usage_limit ?? ''}
              onChange={(event) =>
                field('usage_limit', event.target.value ? Number(event.target.value) : null)
              }
            />
          </Label>
          <Label>
            Bắt đầu (giờ địa phương, tùy chọn)
            <Input
              type="datetime-local"
              value={localTime(form.starts_at)}
              onChange={(event) =>
                field(
                  'starts_at',
                  event.target.value ? new Date(event.target.value).toISOString() : null,
                )
              }
            />
          </Label>
          <Label>
            Kết thúc (giờ địa phương, tùy chọn)
            <Input
              type="datetime-local"
              value={localTime(form.ends_at)}
              onChange={(event) =>
                field(
                  'ends_at',
                  event.target.value ? new Date(event.target.value).toISOString() : null,
                )
              }
            />
          </Label>
        </fieldset>
        {voucher && voucher.status !== 'DRAFT' && (
          <p className="text-sm">
            Điều kiện đã phát hành được giữ nguyên. Tạo mã mới để đổi ưu đãi.
          </p>
        )}
        <fieldset disabled={busy || !canWrite}>
          {voucher && (
            <Label>
              Trạng thái
              <NativeSelect
                value={status}
                onChange={(event) => {
                  const next = voucherStatusOptions[voucher.status].find(
                    (value) => value === event.target.value,
                  );
                  if (next) setStatus(next);
                }}
              >
                {voucherStatusOptions[voucher.status].map((value) => (
                  <option key={value} value={value}>
                    {voucherStatusLabel[value]}
                  </option>
                ))}
              </NativeSelect>
            </Label>
          )}
        </fieldset>
        <div className="flex gap-3">
          {canWrite && (
            <Button disabled={busy} variant="default">
              {busy ? 'Đang lưu…' : 'Lưu mã giảm giá'}
            </Button>
          )}
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>
            Đóng
          </Button>
        </div>
      </form>
    </Modal>
  );
}
