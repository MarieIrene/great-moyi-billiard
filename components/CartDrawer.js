"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiMinus, FiPlus, FiX } from "react-icons/fi";
import { useCart } from "./Providers";
import { useT } from "./Prefs";
import ProductArt from "./ProductArt";
import { fixedPrice, formatRWF, priceLabel } from "@/lib/format";

export function Quantity({ value, onChange, min = 1, max = 99, label }) {
  const t = useT();
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={t("One less")}><FiMinus /></button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t("One more")}><FiPlus /></button>
    </div>
  );
}

export default function CartDrawer() {
  const t = useT();
  const { items, open, setOpen, setQty } = useCart();
  const ref = useRef(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname, setOpen]);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const known = items.reduce((sum, i) => sum + (fixedPrice(i) || 0) * i.qty, 0);
  const unpriced = items.some((i) => fixedPrice(i) == null);

  return (
    <dialog ref={ref} className="drawer" aria-label={t("Your cart")} onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && setOpen(false)}>
      <div className="drawer-inner">
        <div className="drawer-head">
          <h2>{t("Your cart")}</h2>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label={t("Close cart")}><FiX /></button>
        </div>
        {items.length === 0 ? (
          <div className="drawer-empty">
            <p>{t("Your cart is empty.")}</p>
            <Link href="/products" className="btn btn-ink" onClick={() => setOpen(false)}>{t("Browse the shop")}</Link>
          </div>
        ) : (
          <>
            <ul className="cart-lines">
              {items.map((i) => (
                <li key={`${i.id}-${i.size}`}>
                  <div className="cart-thumb"><ProductArt product={i} sizes="80px" /></div>
                  <div>
                    <Link href={`/products/${i.id}`} onClick={() => setOpen(false)}><b>{i.name}</b></Link>
                    <p className="small muted">{[i.size, priceLabel(i)].filter(Boolean).join(" · ")}</p>
                    <div className="cart-line-tools">
                      <Quantity value={i.qty} onChange={(q) => setQty(i, q)} label={t("Quantity of {name}", { name: i.name })} />
                      <button className="text-btn" onClick={() => setQty(i, 0)}>{t("Remove")}</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="drawer-foot">
              {known > 0 && <p className="sum-row"><span>{unpriced ? t("Items with a set price") : t("Subtotal")}</span><b>{formatRWF(known)}</b></p>}
              <p className="small muted">
                {unpriced ? t("We will confirm the other prices before you pay.") : t("Delivery is confirmed before you pay.")}
              </p>
              <Link href="/checkout" className="btn btn-gold btn-block" onClick={() => setOpen(false)}>{t("Continue to order")}</Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
