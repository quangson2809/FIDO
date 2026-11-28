import { useContext } from 'react';
import { CartContext, type CartContextValue } from '../context/cartContext';

export const useCart = (): CartContextValue => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart phải được gọi bên trong CartProvider');
  return context;
};
