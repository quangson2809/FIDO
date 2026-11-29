import { voucherService } from '@/features/promotion/api/service';
import {
  voucherRequestFields,
  voucherSubmission,
} from '@/features/promotion/model/voucherFormModel';
import type { VoucherDetail, VoucherInput, VoucherStatus } from '@/features/promotion/types';
import { getApiErrorMessage } from '@/services/http/apiError';
import { useRef, useState, type FormEvent } from 'react';

const blank: VoucherInput = {
  code: '',
  discount_type: 'FIXED',
  discount_value: 0,
  minimum_order_value: 0,
  maximum_discount: null,
  starts_at: null,
  ends_at: null,
  usage_limit: null,
};

export function useVoucherForm({
  voucher,
  canWrite,
  onSaved,
}: {
  voucher: VoucherDetail | null;
  canWrite: boolean;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<VoucherInput>(() =>
    voucher ? voucherRequestFields(voucher) : blank,
  );
  const [status, setStatus] = useState<VoucherStatus>(voucher?.status ?? 'DRAFT');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const field = <K extends keyof VoucherInput>(key: K, value: VoucherInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (pending.current || !canWrite) return;
    const input = voucherSubmission(form);
    if (
      !Number.isSafeInteger(input.discount_value) ||
      input.discount_value <= 0 ||
      (input.discount_type === 'PERCENT' && input.discount_value > 10000)
    ) {
      setError('Giá trị giảm phải là số tiền VND nguyên dương hoặc tỷ lệ từ 0,01% đến 100%.');
      return;
    }
    if (input.starts_at && input.ends_at && new Date(input.ends_at) <= new Date(input.starts_at)) {
      setError('Ngày kết thúc phải sau ngày bắt đầu.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      if (voucher)
        await voucherService.update(
          voucher.id,
          voucher.status === 'DRAFT' ? { ...input, status } : { status },
        );
      else await voucherService.create(input);
      onSaved();
    } catch (requestError: unknown) {
      setError(getApiErrorMessage(requestError, 'Không thể lưu mã giảm giá.'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return { form, setForm, status, setStatus, busy, error, field, save };
}
