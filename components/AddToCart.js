"use client";
import { useState } from "react";
import { FiShoppingCart } from "react-icons/fi";
import { useCart } from "./Providers";
import { Quantity } from "./CartDrawer";
import { Choice } from "./EarningsCalculator";
import ContactLink from "./ContactLink";
import { isAvailable } from "@/lib/format";

export default function AddToCart({ product }) {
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
      {product.sizes?.length > 0 && <Choice legend="Size" name="size" options={product.sizes} value={size} onChange={setSize} />}
      <div className="actions">
        {available && (
          <>
            <Quantity value={qty} onChange={setQty} max={product.stockQty ?? 99} label="Quantity" />
            <button className="btn btn-gold" onClick={onAdd}><FiShoppingCart /> Add to cart</button>
          </>
        )}
        <ContactLink text={`Hello, I am interested in ${product.name}${size ? ` (${size})` : ""}. Is it available?`} />
      </div>
    </div>
  );
}
