import type { AddressDto, AddressInput } from '../types';
export type AddressFieldKey =
  'recipient_name' | 'recipient_phone' | 'province' | 'district' | 'ward' | 'address_line';

export const emptyAddressInput = (): AddressInput => ({
  recipient_name: '',
  recipient_phone: '',
  province: '',
  district: '',
  ward: '',
  address_line: '',
});

export const addressInputFromDto = (address: AddressDto): AddressInput => ({
  recipient_name: address.recipient_name ?? '',
  recipient_phone: address.recipient_phone ?? '',
  province: address.province ?? '',
  district: address.district ?? '',
  ward: address.ward ?? '',
  address_line: address.address_line ?? '',
  is_default: address.is_default,
});

export const normalizeAddressInput = (input: AddressInput): AddressInput | null => {
  const normalized: AddressInput = {
    recipient_name: input.recipient_name.trim(),
    recipient_phone: input.recipient_phone.trim(),
    province: input.province.trim(),
    district: input.district.trim(),
    ward: input.ward.trim(),
    address_line: input.address_line.trim(),
    ...(typeof input.is_default === 'boolean' ? { is_default: input.is_default } : {}),
  };
  const required: AddressFieldKey[] = [
    'recipient_name',
    'recipient_phone',
    'province',
    'district',
    'ward',
    'address_line',
  ];
  return required.every((field) => normalized[field].length > 0) ? normalized : null;
};
