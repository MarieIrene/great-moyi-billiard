"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, useSettings, useUser } from "./Providers";
import { Quantity } from "./CartDrawer";
import { Choice } from "./EarningsCalculator";
import LoginPrompt from "./LoginPrompt";
import ContactFields from "./ContactFields";
import { rememberRef, send } from "@/lib/client";
import { fixedPrice, formatRWF, isAvailable, priceLabel } from "@/lib/format";

export default function CheckoutForm({ products }) {
  const router = useRouter();
  const settings = useSettings();
  const user = useUser();
  const { items, ready, setQty, clear } = useCart();
  const [fulfilment, setFulfilment] = useState("delivery");
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  if (!ready) return <p className="muted">Loading your cart…</p>;
  if (state === "done") return <p className="muted" role="status">Order sent. Opening your order page…</p>;
  if (!items.length) {
    return (
      <div className="empty">
        <p>Your cart is empty.</p>
        <Link href="/products" className="btn btn-ink">Browse the shop</Link>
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
      router.push(`/track?ref=${ref}&new=1`);
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  return (
    <div className="two-col">
      {settings.requireLogin && !user ? (
        <LoginPrompt title="Log in to send your order" next="/checkout">
          Your cart is saved and will be here when you come back. An account is free and takes less than a minute.
        </LoginPrompt>
      ) : (
      <form className="form" onSubmit={onSubmit}>
        <h2>Your details</h2>
        <ContactFields />
        <Choice
          legend="How would you like to get it?"
          name="fulfilment"
          options={[{ value: "delivery", label: "Delivery" }, { value: "pickup", label: "Pick up at the showroom" }]}
          value={fulfilment}
          onChange={setFulfilment}
        />
        {fulfilment === "delivery" ? (
          <label>Delivery address<input name="location" required maxLength={200} placeholder="District, sector and a nearby landmark" /></label>
        ) : (
          <p className="notice">Pick up at {[settings.address, settings.landmark].filter(Boolean).join(", ")}. Please wait for our confirmation before you come.</p>
        )}
        <label>Notes (optional)<textarea name="note" rows={3} maxLength={1000} placeholder="Colour, logo, or the best time to call" /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-gold btn-lg" disabled={blocked || state === "sending"}>{state === "sending" ? "Sending…" : "Send order"}</button>
        <p className="small muted">You pay nothing now. By sending this order you accept our <Link href="/terms" className="link">terms</Link>.</p>
      </form>
      )}

      <aside className="summary">
        <h2>Your order</h2>
        <ul className="summary-lines">
          {lines.map(({ item, product, ok }) => (
            <li key={`${item.id}-${item.size}`}>
              <div>
                <b>{product?.name || item.name}</b>
                <span className="small muted">{[item.size, product && priceLabel(product)].filter(Boolean).join(" · ")}</span>
                {!ok && <span className="form-error">No longer available. Please remove it.</span>}
              </div>
              <div className="cart-line-tools">
                {ok && <Quantity value={item.qty} onChange={(q) => setQty(item, q)} max={product.stockQty ?? 99} label={`Quantity of ${item.name}`} />}
                <button type="button" className="text-btn" onClick={() => setQty(item, 0)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        {known > 0 && <p className="sum-row"><span>{unpriced ? "Items with a set price" : "Subtotal"}</span><b>{formatRWF(known)}</b></p>}
        {unpriced && <p className="sum-row"><span>Other items</span><span>We will confirm</span></p>}
        <p className="sum-row"><span>{fulfilment === "pickup" ? "Pickup" : "Delivery"}</span><span>{fulfilment === "pickup" ? "Free" : "We will confirm"}</span></p>
        <p className="small muted">We check stock and confirm your total first. Then you pay with Mobile Money.</p>
      </aside>
    </div>
  );
}
