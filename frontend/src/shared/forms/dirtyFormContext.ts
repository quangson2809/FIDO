import { createContext, useContext, useEffect, useId } from 'react';
export const DirtyFormContext = createContext<{
  register: (id: string, dirty: boolean) => void;
  confirmDiscard: () => boolean;
}>({ register: () => {}, confirmDiscard: () => true });
export const discardChanges = () =>
  window.confirm('Có dữ liệu chưa lưu. Rời biểu mẫu và bỏ các thay đổi này?');
export function useDirtyFormRegistration(dirty: boolean) {
  const { register } = useContext(DirtyFormContext);
  const id = useId();
  useEffect(() => {
    register(id, dirty);
    return () => register(id, false);
  }, [dirty, id, register]);
  return {
    canDiscard: () => !dirty || discardChanges(),
    clear: () => register(id, false),
  };
}

export function useDirtyForm(dirty: boolean) {
  return useDirtyFormRegistration(dirty).canDiscard;
}
