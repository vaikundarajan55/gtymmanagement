import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { local, KEYS } from '../lib/storage';

// Cart persists on the device. Prices are for display only — the server re-prices at checkout.
export const MAX_PEOPLE = 10;
export const itemKey = (i) => (i.type === 'plan' ? `plan-${i.plan}` : `class-${i.classId}-${i.date}-${i.time}`);

const clampQty = (q) => Math.max(1, Math.min(MAX_PEOPLE, q));

function reducer(items, action) {
  switch (action.type) {
    case 'load': return action.items;
    case 'add': {
      const p = action.item;
      const key = itemKey(p);
      const existing = items.find((i) => i.key === key);
      if (existing) {
        if (existing.type !== 'class') return items;
        return items.map((i) => (i.key === key ? { ...i, qty: clampQty(i.qty + (p.qty || 1)) } : i));
      }
      return [...items, { ...p, key, qty: p.type === 'plan' ? 1 : clampQty(p.qty || 1) }];
    }
    case 'qty': return items.map((i) => (i.key === action.key && i.type === 'class' ? { ...i, qty: clampQty(action.qty) } : i));
    case 'remove': return items.filter((i) => i.key !== action.key);
    case 'clear': return [];
    default: return items;
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, null);

  useEffect(() => { local.getJSON(KEYS.cart, []).then((saved) => dispatch({ type: 'load', items: saved })); }, []);
  useEffect(() => { if (items) local.setJSON(KEYS.cart, items); }, [items]);

  const value = useMemo(() => {
    const list = items || [];
    return {
      items: list,
      count: list.reduce((n, i) => n + i.qty, 0),
      subtotal: list.reduce((n, i) => n + i.price * i.qty, 0),
      addItem: (item) => dispatch({ type: 'add', item }),
      setQty: (key, qty) => dispatch({ type: 'qty', key, qty }),
      removeItem: (key) => dispatch({ type: 'remove', key }),
      clearCart: () => dispatch({ type: 'clear' }),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
