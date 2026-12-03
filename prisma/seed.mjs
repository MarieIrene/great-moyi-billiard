// Adds the starting products, services and questions: run "npm run db:seed".
// Each list is added only while its table is empty, so running this again never
// brings back something deleted in the admin or undoes a change made there.
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";
import { seedFaqs, seedServices } from "../lib/seed.js";

const prisma = new PrismaClient();
const products = JSON.parse(readFileSync(new URL("./products.json", import.meta.url), "utf8"));

const product = (p) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price ?? null,
  priceMax: p.priceMax ?? null,
  stockQty: p.stockQty ?? null,
  image: p.image || "",
  summary: p.summary || "",
  description: p.description || "",
  sizes: p.sizes || [],
  features: p.features || [],
  featured: Boolean(p.featured),
  inStock: p.inStock !== false,
});

async function fill(name, model, rows) {
  if ((await prisma[model].count()) > 0) return console.log(`${name}: already there, left as it is`);
  for (const data of rows) await prisma[model].create({ data }); // one by one, to keep the order
  console.log(`${name}: added ${rows.length}`);
}

try {
  await fill("Products", "product", products.map(product));
  await fill("Services", "service", seedServices);
  await fill("Questions", "faq", seedFaqs);
} finally {
  await prisma.$disconnect();
}
