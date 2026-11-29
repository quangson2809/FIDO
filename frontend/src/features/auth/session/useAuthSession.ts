import { useContext } from 'react';
import { AuthSessionContext, type AuthSessionContextValue } from './sessionContext';

export const useAuthSession = (): AuthSessionContextValue => {
  const context = useContext(AuthSessionContext);
  if (!context) throw new Error('useAuthSession phải được gọi bên trong AuthSessionProvider');
  return context;
};
