import Link from "next/link";
import { notFound } from "next/navigation";
import { FiCheck } from "react-icons/fi";
import AddToCart from "@/components/AddToCart";
import ProductArt from "@/components/ProductArt";
import ProductCard from "@/components/ProductCard";
import { ReviewForm, ReviewList } from "@/components/Reviews";
import { getProduct, getProducts, getPublicReviews } from "@/lib/db";
import { isAvailable, priceLabel } from "@/lib/format";
import { categories } from "@/lib/site";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [product, t] = await Promise.all([getProduct(id), getT()]);
  if (!product) return { title: t("Product not found") };
  return { title: product.name, description: [product.summary, priceLabel(product)].filter(Boolean).join(" ") };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const [product, products, reviews, t] = await Promise.all([getProduct(id), getProducts(), getPublicReviews(id), getT()]);
  if (!product) notFound();

  const category = categories.find((c) => c.id === product.category);
  const related = products.filter((p) => p.category === product.category && p.id !== id).slice(0, 4);
  const available = isAvailable(product);

  return (
    <div className="container product-page">
      <nav className="crumbs" aria-label={t("Breadcrumb")}>
        <Link href="/products">{t("Shop")}</Link> <span aria-hidden="true">/</span>{" "}
        <Link href={`/products?category=${product.category}`}>{category && t(category.label)}</Link>
      </nav>
      <div className="product-detail">
        <div className="product-visual product-visual-lg"><ProductArt product={product} sizes="(max-width: 900px) 100vw, 600px" priority /></div>
        <div>
          <h1>{product.name}</h1>
          {priceLabel(product) && <p className="price price-lg">{priceLabel(product)}</p>}
          <p className={available ? "stock" : "stock stock-out"}>
            {available ? t("Available. We confirm stock when you order.") : t("Out of stock. Ask us when it is coming back.")}
          </p>
          <p>{product.description || product.summary}</p>
          <AddToCart key={product.id} product={product} />
          {product.features?.length > 0 && (
            <ul className="ticks">{product.features.map((f) => <li key={f}><FiCheck /> {f}</li>)}</ul>
          )}
        </div>
      </div>

      <section className="section-tight two-col">
        <div>
          <h2>{t("Reviews")}</h2>
          {reviews.length > 0 ? <ReviewList reviews={reviews} /> : <p className="muted">{t("No reviews yet. If you own this product, be the first to write one.")}</p>}
        </div>
        <details className="disclosure">
          <summary>{t("Write a review")}</summary>
          <ReviewForm productId={product.id} />
        </details>
      </section>

      {related.length > 0 && (
        <section className="section-tight">
          <h2>{t("More in {category}", { category: category ? t(category.label).toLowerCase() : "" })}</h2>
          <div className="product-grid product-grid-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
