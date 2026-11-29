import { StorefrontIcon } from '@/shared/components/StorefrontIcon';
import { FormField } from '@/shared/components/FormField';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { NativeSelect } from '@/shared/ui/native-select';
import { Textarea } from '@/shared/ui/textarea';
import type { AddressDto } from '../../auth/types';
import type { recipientErrors } from '../model/recipientValidation';
import type { RecipientDraft } from '../types';
interface RecipientFormProps {
  values: RecipientDraft;
  onChange: (field: keyof RecipientDraft, value: string) => void;
  fieldErrors: ReturnType<typeof recipientErrors>;
  validationVisible: boolean;
  onBlur: () => void;
  addresses: AddressDto[];
  addressChoice: string;
  onAddressChoice: (value: string) => void;
  profileLoading: boolean;
  profileError: string | null;
  onRetry: () => void;
  disabled: boolean;
}
export function RecipientForm({
  values,
  onChange,
  fieldErrors,
  validationVisible,
  onBlur,
  addresses,
  addressChoice,
  onAddressChoice,
  profileLoading,
  profileError,
  onRetry,
  disabled,
}: RecipientFormProps) {
  return (
    <section className="border border-[#E8E9E3] bg-white p-4 shadow-sm sm:p-7">
      <div className="mb-5 flex items-center gap-3 border-b border-[#E8E9E3] pb-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFDF5] text-[#0B2419] ring-1 ring-[#E8E9E3]">
          <StorefrontIcon name="local_shipping" className="h-5 w-5 text-[20px]" />
        </span>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#687069]">Nhận hàng</p>
          <h2 className="font-serif text-xl">Thông tin người nhận</h2>
        </div>
      </div>

      {profileLoading && (
        <p role="status" className="mb-4 text-sm">
          Đang tải thông tin nhận hàng...
        </p>
      )}
      {profileError && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {profileError}
          <Button variant="secondary" type="button" onClick={onRetry} className="mt-2">
            Thử tải thông tin lại
          </Button>
        </p>
      )}

      {addresses.length > 0 && (
        <Label className="mb-5 block">
          <span className="mb-2 block text-sm font-semibold">Địa chỉ đã lưu</span>
          <NativeSelect
            variant="default"

            aria-label="Địa chỉ đã lưu"
            value={addressChoice}
            disabled={disabled}
            onChange={(event) => onAddressChoice(event.target.value)}
          >
            <option value="new">Nhập địa chỉ mới</option>
            {addresses.map((item) => (
              <option key={item.address_id} value={item.address_id}>
                {item.address_text || `Địa chỉ #${item.address_id}`}
                {item.is_default ? ' (mặc định)' : ''}
              </option>
            ))}
          </NativeSelect>
          <span className="mt-1 block text-xs text-[#687069]">
            Chọn một địa chỉ để điền các trường có sẵn; kiểm tra lại trước khi báo giá.
          </span>
        </Label>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          variant="storefront"
          label="Họ tên người nhận *"
          error={validationVisible ? fieldErrors.name : null}
          errorId="checkout-name-error"
        >
          <Input
            variant="default"
            id="checkout-name"
            type="text"
            autoComplete="name"
            maxLength={150}
            disabled={disabled}
            value={values.recipientName}
            onBlur={() => onBlur()}
            aria-invalid={validationVisible && Boolean(fieldErrors.name)}
            aria-describedby="checkout-name-error"
            onChange={(event) => {
              onChange('recipientName', event.target.value);
            }}
          />
        </FormField>
        <FormField
          variant="storefront"
          label="Số điện thoại người nhận *"
          error={validationVisible ? fieldErrors.phone : null}
          errorId="checkout-phone-error"
        >
          <Input
            variant="default"
            id="checkout-phone"
            type="tel"
            autoComplete="tel"
            maxLength={20}
            disabled={disabled}
            value={values.phone}
            onBlur={() => onBlur()}
            aria-invalid={validationVisible && Boolean(fieldErrors.phone)}
            aria-describedby="checkout-phone-error"
            onChange={(event) => {
              onChange('phone', event.target.value);
            }}
          />
        </FormField>
        <FormField
          variant="storefront"
          label="Tỉnh / thành phố *"
          error={validationVisible ? fieldErrors.province : null}
          errorId="checkout-province-error"
        >
          <Input
            variant="default"
            id="checkout-province"
            autoComplete="address-level1"
            maxLength={120}
            disabled={disabled}
            value={values.province}
            onBlur={() => onBlur()}
            aria-invalid={validationVisible && Boolean(fieldErrors.province)}
            aria-describedby="checkout-province-error"
            onChange={(event) => {
              onChange('province', event.target.value);
            }}
          />
        </FormField>
        <FormField
          variant="storefront"
          label="Quận / huyện *"
          error={validationVisible ? fieldErrors.district : null}
          errorId="checkout-district-error"
        >
          <Input
            variant="default"
            id="checkout-district"
            autoComplete="address-level2"
            maxLength={120}
            disabled={disabled}
            value={values.district}
            onBlur={() => onBlur()}
            aria-invalid={validationVisible && Boolean(fieldErrors.district)}
            aria-describedby="checkout-district-error"
            onChange={(event) => {
              onChange('district', event.target.value);
            }}
          />
        </FormField>
        <FormField
          variant="storefront"
          label="Phường / xã *"
          error={validationVisible ? fieldErrors.ward : null}
          errorId="checkout-ward-error"
        >
          <Input
            variant="default"
            id="checkout-ward"
            autoComplete="address-level3"
            maxLength={120}
            disabled={disabled}
            value={values.ward}
            onBlur={() => onBlur()}
            aria-invalid={validationVisible && Boolean(fieldErrors.ward)}
            aria-describedby="checkout-ward-error"
            onChange={(event) => {
              onChange('ward', event.target.value);
            }}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            variant="storefront"
            label="Địa chỉ cụ thể *"
            error={validationVisible ? fieldErrors.addressLine : null}
            errorId="checkout-address-line-error"
          >
            <Textarea
              variant="default"
              id="checkout-address-line"
              autoComplete="street-address"
              rows={3}
              maxLength={500}
              disabled={disabled}
              value={values.addressLine}
              onBlur={() => onBlur()}
              aria-invalid={validationVisible && Boolean(fieldErrors.addressLine)}
              aria-describedby="checkout-address-line-error"
              onChange={(event) => {
                onChange('addressLine', event.target.value);
              }}
              className="resize-y"
              placeholder="Số nhà, tên đường, tòa nhà..."
            />
          </FormField>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-grey">
        Địa chỉ này chỉ dùng cho đơn hàng. Bạn có thể lưu địa chỉ trong Hồ sơ của tôi.
      </p>
    </section>
  );
}
