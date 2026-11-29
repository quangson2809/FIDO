import { profileService } from '@/features/auth/api/profileService';
import { emptyAddressInput, normalizeAddressInput } from '@/features/auth/model/addressForm';
import type { AddressInput, MeDto } from '@/features/auth/types';
import { getStorefrontErrorMessage } from '@/services/http/storefrontError';
import { useToast } from '@/shared/components/toast/useToast';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function useProfile() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<MeDto | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [newAddress, setNewAddress] = useState<AddressInput>(emptyAddressInput);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [editingAddress, setEditingAddress] = useState<AddressInput>(emptyAddressInput);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const me = await profileService.getMe();
        if (!active) return;
        setProfile(me);
        setFullName(me.account.full_name ?? '');
        setEmail(me.account.email ?? '');
        setError(null);
      } catch (requestError: unknown) {
        if (active)
          setError(
            getStorefrontErrorMessage(
              requestError,
              'Không thể tải hồ sơ. Vui lòng đăng nhập lại nếu phiên đã hết hạn.',
            ),
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, [retry]);

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedName = fullName.trim();
    const normalizedEmail = email.trim();
    if (!normalizedName) {
      showToast('Họ và tên không được để trống.');
      return;
    }
    setSavingProfile(true);
    try {
      const account = await profileService.updateProfile({
        full_name: normalizedName,
        ...(normalizedEmail ? { email: normalizedEmail } : {}),
      });
      setProfile((current) => (current ? { ...current, account } : current));
      setFullName(account.full_name ?? normalizedName);
      setEmail(account.email ?? '');
      showToast('Đã cập nhật hồ sơ.');
    } catch (requestError: unknown) {
      showToast(getStorefrontErrorMessage(requestError, 'Không thể cập nhật hồ sơ.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizeAddressInput(newAddress);
    if (!normalized) {
      showToast('Vui lòng nhập đầy đủ thông tin người nhận và địa chỉ.');
      return;
    }
    setSavingAddress(true);
    try {
      const address = await profileService.addAddress(normalized);
      setProfile((current) =>
        current ? { ...current, addresses: [...current.addresses, address] } : current,
      );
      setNewAddress(emptyAddressInput());
      showToast('Đã thêm địa chỉ.');
    } catch (requestError: unknown) {
      showToast(getStorefrontErrorMessage(requestError, 'Không thể thêm địa chỉ.'));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleUpdateAddress = async (addressId: number) => {
    const normalized = normalizeAddressInput(editingAddress);
    if (!normalized) {
      showToast('Vui lòng nhập đầy đủ thông tin người nhận và địa chỉ.');
      return;
    }
    setSavingAddress(true);
    try {
      const updated = await profileService.updateAddress(addressId, normalized);
      setProfile((current) =>
        current
          ? {
              ...current,
              addresses: current.addresses.map((address) =>
                address.address_id === addressId ? updated : address,
              ),
            }
          : current,
      );
      setEditingAddressId(null);
      setEditingAddress(emptyAddressInput());
      showToast('Đã cập nhật địa chỉ.');
    } catch (requestError: unknown) {
      showToast(getStorefrontErrorMessage(requestError, 'Không thể cập nhật địa chỉ.'));
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId: number) => {
    setSavingAddress(true);
    try {
      await profileService.deleteAddress(addressId);
      setProfile((current) =>
        current
          ? {
              ...current,
              addresses: current.addresses.filter((address) => address.address_id !== addressId),
            }
          : current,
      );
      showToast('Đã xóa địa chỉ.');
    } catch (requestError: unknown) {
      showToast(getStorefrontErrorMessage(requestError, 'Không thể xóa địa chỉ.'));
    } finally {
      setSavingAddress(false);
    }
  };

  return {
    navigate,
    profile,
    fullName,
    setFullName,
    email,
    setEmail,
    newAddress,
    setNewAddress,
    editingAddressId,
    setEditingAddressId,
    editingAddress,
    setEditingAddress,
    setRetry,
    loading,
    savingProfile,
    savingAddress,
    error,
    handleSaveProfile,
    handleAddAddress,
    handleUpdateAddress,
    handleDeleteAddress,
  };
}
