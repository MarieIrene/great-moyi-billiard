"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, useSettings, useUser } from "./Providers";
import { Quantity } from "./CartDrawer";
import { Choice } from "./EarningsCalculator";
import ContactFields from "./ContactFields";
import { useT } from "./Prefs";
import { rememberRef, send } from "@/lib/client";
import { fixedPrice, formatRWF, isAvailable, priceLabel } from "@/lib/format";

export default function CheckoutForm({ products }) {
  const t = useT();
  const router = useRouter();
  const settings = useSettings();
  const user = useUser();
  const { items, ready, setQty, clear } = useCart();
  const [fulfilment, setFulfilment] = useState("delivery");
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  if (!ready) return <p className="muted">{t("Loading your cart…")}</p>;
  if (state === "done") return <p className="muted" role="status">{t("Order sent. Opening your order page…")}</p>;
  if (!items.length) {
    return (
      <div className="empty">
        <p>{t("Your cart is empty.")}</p>
        <Link href="/products" className="btn btn-ink">{t("Browse the shop")}</Link>
      </div>
    );
  }

  // Always show the latest price and stock, not what was saved when the item was added.
  const lines = items.map((item) => {
    const product = products.find((p) => p.id === item.id);
    const ok = product && isAvailable(product) && (!product.sizes?.length || product.sizes.includes(item.size));
    return { item, product, ok };
  });
  const blocked = lines.some((l) => !l.ok);
  const known = lines.reduce((sum, { item, product }) => sum + (product ? fixedPrice(product) || 0 : 0) * item.qty, 0);
  const unpriced = lines.some(({ product }) => product && fixedPrice(product) == null);

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setError("");
    try {
      const { ref } = await send("/api/orders", {
        ...form,
        fulfilment,
        items: items.map(({ id, size, qty }) => ({ id, size, qty })),
      });
      if (user?.role !== "customer") rememberRef(ref, form.phone); // customers find it in their account
      setState("done");
      clear();
      router.push(`/book?tab=track&ref=${ref}&new=1`);
    } catch (err) {
      setError(t(err.message));
      setState("idle");
    }
  }

  return (
    <div className="two-col">
      <form className="form" onSubmit={onSubmit}>
        <h2>{t("Your details")}</h2>
        <ContactFields />
        <Choice
          legend={t("How would you like to get it?")}
          name="fulfilment"
          options={[{ value: "delivery", label: t("Delivery") }, { value: "pickup", label: t("Pick up at the showroom") }]}
          value={fulfilment}
          onChange={setFulfilment}
        />
        {fulfilment === "delivery" ? (
          <label>{t("Delivery address")}<input name="location" required maxLength={200} placeholder={t("District, sector and a nearby landmark")} /></label>
        ) : (
          <p className="notice">{t("Pick up at {place}. Please wait for our confirmation before you come.", { place: [settings.address, t(settings.landmark)].filter(Boolean).join(", ") })}</p>
        )}
        <label>{t("Notes (optional)")}<textarea name="note" rows={3} maxLength={1000} placeholder={t("Colour, logo, or the best time to call")} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-gold btn-lg" disabled={blocked || state === "sending"}>{state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />{t("Sending…")}</> : unpriced ? t("Send order") : t("Send order and pay")}</button>
        <p className="small muted">{unpriced ? t("Some prices still need confirming: we send you the total, then you pay.") : t("Next you pay with Mobile Money on your order page.")} {t("By sending this order you accept our")} <Link href="/terms" className="link">{t("terms")}</Link>.</p>
      </form>

      <aside className="summary">
        <h2>{t("Your order")}</h2>
        <ul className="summary-lines">
          {lines.map(({ item, product, ok }) => (
            <li key={`${item.id}-${item.size}`}>
              <div>
                <b>{product?.name || item.name}</b>
                <span className="small muted">{[item.size, product && priceLabel(product)].filter(Boolean).join(" · ")}</span>
                {!ok && <span className="form-error">{t("No longer available. Please remove it.")}</span>}
              </div>
              <div className="cart-line-tools">
                {ok && <Quantity value={item.qty} onChange={(q) => setQty(item, q)} max={product.stockQty ?? 99} label={t("Quantity of {name}", { name: item.name })} />}
                <button type="button" className="text-btn" onClick={() => setQty(item, 0)}>{t("Remove")}</button>
              </div>
            </li>
          ))}
        </ul>
        {known > 0 && <p className="sum-row"><span>{unpriced ? t("Items with a set price") : t("Subtotal")}</span><b>{formatRWF(known)}</b></p>}
        {unpriced && <p className="sum-row"><span>{t("Other items")}</span><span>{t("We will confirm")}</span></p>}
        <p className="sum-row"><span>{fulfilment === "pickup" ? t("Pickup") : t("Delivery")}</span><span>{fulfilment === "pickup" ? t("Free") : t("Free in our service areas")}</span></p>
        {known > 0 && !unpriced && <p className="sum-row sum-total"><span>{t("Total to pay")}</span><b>{formatRWF(known)}</b></p>}
        <p className="small muted">{unpriced ? t("We check stock and confirm your total first. Then you pay with Mobile Money.") : t("You pay with Mobile Money right after sending the order.")}</p>
      </aside>
    </div>
  );
}
