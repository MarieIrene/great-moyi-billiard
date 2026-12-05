"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const SettingsContext = createContext({});
const UserContext = createContext(null);
const CartContext = createContext(null);

export const useSettings = () => useContext(SettingsContext);
// null for guests, or { role, name, phone, email }
export const useUser = () => useContext(UserContext);
export const useCart = () => useContext(CartContext);

const KEY = "moyi-cart";
const sameLine = (a, b) => a.id === b.id && a.size === b.size;

export default function Providers({ settings, user, children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const read = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (Array.isArray(saved)) setItems(saved.filter((i) => i?.id && i.qty > 0));
      } catch {
        // Nothing saved, or storage is blocked: start with an empty cart.
      }
    };
    read();
    setReady(true);
    // Keeps the cart the same in every open tab.
    const onStorage = (e) => e.key === KEY && read();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // Storage is blocked: the cart still works until the page is closed.
    }
  }, [items, ready]);

  // open: false adds without opening the cart (for "Order now", which goes to checkout).
  const add = useCallback((line, { open: show = true } = {}) => {
    setItems((list) =>
      list.some((i) => sameLine(i, line))
        ? list.map((i) => (sameLine(i, line) ? { ...i, qty: Math.min(99, i.qty + line.qty) } : i))
        : [...list, line]
    );
    if (show) setOpen(true);
  }, []);

  const setQty = useCallback((line, qty) => {
    setItems((list) =>
      qty < 1 ? list.filter((i) => !sameLine(i, line)) : list.map((i) => (sameLine(i, line) ? { ...i, qty: Math.min(99, qty) } : i))
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const cart = useMemo(
    () => ({ items, ready, open, setOpen, add, setQty, clear, count: items.reduce((n, i) => n + i.qty, 0) }),
    [items, ready, open, add, setQty, clear]
  );

  return (
    <SettingsContext.Provider value={settings}>
      <UserContext.Provider value={user}>
        <CartContext.Provider value={cart}>{children}</CartContext.Provider>
      </UserContext.Provider>
    </SettingsContext.Provider>
  );
}
