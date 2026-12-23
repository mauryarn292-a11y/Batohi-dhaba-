import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ApiMenuItem, ApiRestaurant } from '../types/platform';

export interface CartEntry {
  item: ApiMenuItem;
  quantity: number;
}

interface CartContextValue {
  restaurantId: string | null;
  restaurantName: string;
  restaurantPhone: string;
  gstRatePercent: number;
  items: Record<string, CartEntry>;
  totalItems: number;
  pricedSubtotal: number;
  hasUnpriced: boolean;
  addItem: (restaurant: ApiRestaurant, item: ApiMenuItem) => { switched?: boolean };
  decrementItem: (itemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantPhone, setRestaurantPhone] = useState('');
  const [gstRatePercent, setGstRatePercent] = useState(5);
  const [items, setItems] = useState<Record<string, CartEntry>>({});

  const addItem = useCallback(
    (restaurant: ApiRestaurant, item: ApiMenuItem) => {
      let switched = false;
      setItems((prev) => {
        if (restaurantId && restaurantId !== restaurant.id && Object.keys(prev).length > 0) {
          switched = true;
          return { [item.id]: { item, quantity: 1 } };
        }
        const existing = prev[item.id];
        return {
          ...prev,
          [item.id]: {
            item,
            quantity: (existing?.quantity ?? 0) + 1,
          },
        };
      });
      setRestaurantId(restaurant.id);
      setRestaurantName(restaurant.name);
      setRestaurantPhone(restaurant.whatsapp || restaurant.phone.replace(/[^\d]/g, ''));
      setGstRatePercent(restaurant.gstRatePercent || 5);
      return { switched };
    },
    [restaurantId],
  );

  const decrementItem = useCallback((itemId: string) => {
    setItems((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return {
        ...prev,
        [itemId]: { ...existing, quantity: existing.quantity - 1 },
      };
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems({});
  }, []);

  const { totalItems, pricedSubtotal, hasUnpriced } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    let unpriced = false;
    for (const entry of Object.values(items)) {
      count += entry.quantity;
      if (typeof entry.item.price === 'number' && entry.item.price > 0) {
        subtotal += entry.item.price * entry.quantity;
      } else {
        unpriced = true;
      }
    }
    return { totalItems: count, pricedSubtotal: subtotal, hasUnpriced: unpriced };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        restaurantId,
        restaurantName,
        restaurantPhone,
        gstRatePercent,
        items,
        totalItems,
        pricedSubtotal,
        hasUnpriced,
        addItem,
        decrementItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
