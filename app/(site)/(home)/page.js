import Link from "next/link";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import HeroTable from "@/components/HeroTable";
import InstallCard from "@/components/InstallApp";
import ProductCard from "@/components/ProductCard";
import EarningsCalculator from "@/components/EarningsCalculator";
import HomeDesigner from "@/components/HomeDesigner";
import ContactLink from "@/components/ContactLink";
import TableStory from "@/components/TableStory";
import FaqList from "@/components/FaqList";
import { ReviewList } from "@/components/Reviews";
import { getFaqs, getProducts, getPublicReviews, getSettings } from "@/lib/db";

export default async function Home() {
  const [products, faqs, reviews, settings] = await Promise.all([
    getProducts(), getFaqs(), getPublicReviews(), getSettings(),
  ]);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const smartTable = products.find((p) => p.id === "smart-pooltable");
  const activeFaqs = faqs.filter((f) => f.active).slice(0, 4);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Pool tables, delivered and <em>ready to play</em></h1>
            <p>
              Great Moyi Billiards sells, installs and repairs pool tables in Rwanda, for homes, bars and clubs.
              Order online or book our team.
            </p>
            <div className="actions">
              <Link href="/products" className="btn btn-gold btn-lg">Shop tables</Link>
              <Link href="/book" className="btn btn-line btn-lg">Book a service</Link>
            </div>
          </div>
          <HeroTable />
        </div>
        <ul className="container hero-facts">
          <li>{settings.hours}</li>
          <li>Guarantee with every table</li>
          <li>Pay with Mobile Money</li>
          <li>Free delivery in our service areas</li>
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="section container">
          <div className="section-head">
            <h2>Popular tables</h2>
            <Link href="/products" className="link">See all {products.length} products <FiArrowRight /></Link>
          </div>
          <div className="product-grid product-grid-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <TableStory />

      <section className="section section-gold">
        <div className="container">
          <div className="split-head">
            <h2>What could a Smart Pooltable bring in?</h2>
            <div>
              <p>Players pay with coins or Mobile Money before each game. Choose your price and see what they would pay in total.</p>
              <ul className="ticks">
                <li><FiCheck /> Coin system for 1, 2 or 3 coins per game</li>
                <li><FiCheck /> Mobile Money system, so there are no coins to collect</li>
              </ul>
            </div>
          </div>
          <EarningsCalculator />
          <div className="actions">
            {smartTable && <Link href={`/products/${smartTable.id}`} className="btn btn-ink">See the Smart Pooltable</Link>}
            <Link href="/products?category=machines" className="btn btn-line">Payment systems</Link>
          </div>
        </div>
      </section>

      <section className="section section-mist"><div className="container"><HomeDesigner /></div></section>

      <section className="section container">
        <h2>How ordering works</h2>
        <ol className="steps">
          <li><h3>Choose</h3><p>Add what you want to your cart and send the order. You pay nothing yet.</p></li>
          <li><h3>Confirm and pay</h3><p>We check stock and give you the final price. Then you pay with MoMo.</p></li>
          <li><h3>Play</h3><p>We deliver and install your table. You can follow each step online.</p></li>
        </ol>
      </section>

      {reviews.length > 0 && (
        <section className="section section-mist">
          <div className="container">
            <div className="section-head">
              <h2>What customers say</h2>
              <Link href="/reviews" className="link">All reviews <FiArrowRight /></Link>
            </div>
            <ReviewList reviews={reviews.slice(0, 3)} />
          </div>
        </section>
      )}

      {activeFaqs.length > 0 && (
        <section className="section container faq-split">
          <div>
            <h2>Good to know</h2>
            <Link href="/faq" className="link">More answers <FiArrowRight /></Link>
          </div>
          <FaqList faqs={activeFaqs} />
        </section>
      )}

      <section className="visit">
        <div className="container">
          <div>
            <h2>Come and see the tables</h2>
            <p>{[settings.address, settings.landmark, settings.hours].filter(Boolean).join(". ")}.</p>
          </div>
          <div className="actions">
            <Link href="/book?service=showroom-visit" className="btn btn-ink btn-lg">Plan a visit</Link>
            <ContactLink className="btn btn-line btn-lg" text="Hello Great Moyi Billiards, I would like to visit your showroom.">WhatsApp us</ContactLink>
          </div>
        </div>
      </section>
      <InstallCard />
    </>
  );
}
