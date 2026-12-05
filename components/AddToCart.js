"use client";
import { useState } from "react";
import { FiShoppingCart } from "react-icons/fi";
import { useCart } from "./Providers";
import { Quantity } from "./CartDrawer";
import { Choice } from "./EarningsCalculator";
import ContactLink from "./ContactLink";
import { useT } from "./Prefs";
import { isAvailable } from "@/lib/format";

export default function AddToCart({ product }) {
  const t = useT();
  const { add } = useCart();
  const [size, setSize] = useState(product.sizes?.[0] || "");
  const [qty, setQty] = useState(1);
  const available = isAvailable(product);

  function onAdd() {
    const { id, name, price, priceMax, image, category } = product;
    add({ id, name, price, priceMax, image, category, size, qty });
  }

  return (
    <div className="buy">
      {product.sizes?.length > 0 && <Choice legend={t("Size")} name="size" options={product.sizes} value={size} onChange={setSize} />}
      <div className="actions">
        {available && (
          <>
            <Quantity value={qty} onChange={setQty} max={product.stockQty ?? 99} label={t("Quantity")} />
            <button className="btn btn-gold" onClick={onAdd}><FiShoppingCart /> {t("Add to cart")}</button>
          </>
        )}
        <ContactLink />
      </div>
    </div>
  );
}
