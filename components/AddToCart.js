"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowRight, FiShoppingCart } from "react-icons/fi";
import { useCart } from "./Providers";
import { Quantity } from "./CartDrawer";
import { Choice } from "./EarningsCalculator";
import ContactLink from "./ContactLink";
import { useT } from "./Prefs";
import { isAvailable } from "@/lib/format";

export default function AddToCart({ product }) {
  const t = useT();
  const router = useRouter();
  const { add } = useCart();
  const [size, setSize] = useState(product.sizes?.[0] || "");
  const [qty, setQty] = useState(1);
  const available = isAvailable(product);

  const line = () => {
    const { id, name, price, priceMax, image, category } = product;
    return { id, name, price, priceMax, image, category, size, qty };
  };
  // Straight to checkout, where the customer sends the order and pays.
  function orderNow() {
    add(line(), { open: false });
    router.push("/checkout");
  }

  return (
    <div className="buy">
      {product.sizes?.length > 0 && <Choice legend={t("Size")} name="size" options={product.sizes} value={size} onChange={setSize} />}
      <div className="actions">
        {available && (
          <>
            <Quantity value={qty} onChange={setQty} max={product.stockQty ?? 99} label={t("Quantity")} />
            <button className="btn btn-gold btn-lg" onClick={orderNow}>{t("Order now")} <FiArrowRight aria-hidden="true" /></button>
            <button className="btn btn-line" onClick={() => add(line())}><FiShoppingCart aria-hidden="true" /> {t("Add to cart")}</button>
          </>
        )}
        <ContactLink />
      </div>
    </div>
  );
}
