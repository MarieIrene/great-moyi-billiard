// Business rules for every record on the platform, stored in PostgreSQL with Prisma.
// Pages receive plain objects with dates as ISO text, exactly as before.
import crypto from "crypto";
import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { slugify, normalizePhone, isValidPhone, fixedPrice, kigaliDate, kigaliTime, formatRWF } from "./format";
import { defaultSettings, categories } from "./site";
import { changeNotice, tell } from "./notify";
import { ORDER_STATUSES, BOOKING_STATUSES, PAYMENT_STATUSES, MESSAGE_STATUSES, orderTotals, labelOf } from "./workflow";

// ---------- Helpers ----------
const str = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v, max = 20) =>
  (Array.isArray(v) ? v : String(v || "").split(","))
    .map((x) => str(String(x), 100))
    .filter(Boolean)
    .slice(0, max);
const has = (options, id) => options.some((o) => o.id === id);
const now = () => new Date().toISOString();
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isImage = (v) => /^(https:\/\/|\/(?!\/))/.test(v);
const id = (v) => (typeof v === "string" ? v.slice(0, 100) : ""); // ids from the browser are always text

function isDay(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

// Empty → null, a valid amount → whole number, anything else → undefined.
// 2 billion RWF is the most a PostgreSQL whole-number column holds.
function money(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[\s,]/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= 2e9 ? Math.round(n) : undefined;
}

class Invalid extends Error {}
export const check = (ok, message) => {
  if (!ok) throw new Invalid(message);
};

// Runs a change as one transaction, and turns validation problems into { error }.
// A PostgreSQL lock makes changes run one at a time, even with several copies of the app,
// so two customers can never take the last table or the last booking place.
// If any check fails, nothing is saved.
const WRITE_LOCK = 741302;
// Shop content (products, settings, photos, reviews…) is read from the database once
// and reused for every visitor, which makes pages much faster. Every saved change
// clears it, so visitors and staff always see the latest version.
const CONTENT_TAG = "content";
const shared = (fn, name) => unstable_cache(fn, [name], { tags: [CONTENT_TAG], revalidate: 3600 });
function contentChanged() {
  try {
    revalidateTag(CONTENT_TAG);
  } catch {
    // Outside a request (for example the seed script) there is nothing to clear.
  }
}

export async function change(fn) {
  try {
    const result = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${WRITE_LOCK})`;
        return fn(tx);
      },
      { maxWait: 15000, timeout: 20000 }
    );
    contentChanged();
    return result;
  } catch (err) {
    if (err instanceof Invalid) return { error: err.message };
    throw err;
  }
}

// Dates become ISO text, so records look the same as they always have.
function plain(row) {
  if (!row) return null;
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v]));
}

// ---------- How each kind of record is read and saved ----------
const ORDER_ITEMS = { items: { orderBy: { position: "asc" } } };

const KINDS = {
  products: { model: "product", orderBy: { seq: "asc" } },
  services: { model: "service", orderBy: { seq: "asc" } },
  faqs: { model: "faq", orderBy: { seq: "asc" } },
  gallery: { model: "photo", orderBy: { seq: "desc" } },
  orders: {
    model: "order",
    orderBy: { createdAt: "desc" },
    include: ORDER_ITEMS,
    view: ({ items, ...order }) => ({
      ...plain(order),
      items: items.map(({ productId, name, size, qty, unitPrice }) => ({ productId, name, size, qty, unitPrice })),
    }),
    fields: ["deliveryFee", "discount", "status", "paymentStatus", "txId", "adminNote", "stockTaken", "history", "paidAt", "userId"],
    // Prices are changed by position, because staff edit them line by line.
    saveMore: (tx, order) =>
      Promise.all(order.items.map((line, position) =>
        tx.orderItem.update({ where: { orderId_position: { orderId: order.id, position } }, data: { unitPrice: line.unitPrice } }))),
  },
  bookings: {
    model: "booking",
    orderBy: { createdAt: "desc" },
    fields: ["status", "paymentStatus", "txId", "technician", "adminNote", "price", "date", "time", "history", "paidAt", "userId"],
  },
  messages: {
    model: "message",
    orderBy: { createdAt: "desc" },
    view: ({ design, ...m }) => ({ ...plain(m), ...(design ? { design } : {}) }),
    fields: ["status", "note"],
  },
  reviews: { model: "review", orderBy: { createdAt: "desc" }, fields: ["status"] },
  users: {
    model: "user",
    orderBy: { createdAt: "desc" },
    view: (u) => ({ ...plain(u), email: u.email || "" }),
    fields: ["name", "firstName", "lastName", "phone", "email", "password", "sessionKey", "blocked", "resetAskedAt", "ordersSeenAt", "bookingsSeenAt"],
    data: (u) => ({ email: u.email || null }),
  },
};

const view = (kind, row) => (row ? (KINDS[kind].view || plain)(row) : null);

export async function all(kind, where, db = prisma) {
  const { model, orderBy, include } = KINDS[kind];
  return (await db[model].findMany({ where, orderBy, include })).map((row) => view(kind, row));
}

export async function one(kind, where, db = prisma) {
  const { model, include } = KINDS[kind];
  return view(kind, await db[model].findUnique({ where, include }));
}

// Changes one record. "accept" can refuse a record that was found (for example a wrong phone number).
// Nothing is saved if a check fails.
export function edit(kind, where, fn, accept = () => true) {
  return change(async (tx) => {
    const record = await one(kind, where, tx);
    if (!record || !accept(record)) return { notFound: true };
    await fn(record, tx);
    const { model, fields, data, saveMore } = KINDS[kind];
    await tx[model].update({
      where: { id: record.id },
      data: { ...Object.fromEntries(fields.map((f) => [f, record[f]])), ...data?.(record) },
    });
    await saveMore?.(tx, record);
    return { item: await one(kind, { id: record.id }, tx) };
  });
}

function remove(kind, recordId, guard) {
  return change(async (tx) => {
    const record = await one(kind, { id: id(recordId) }, tx);
    if (!record) return { notFound: true };
    guard?.(record);
    await tx[KINDS[kind].model].delete({ where: { id: record.id } });
    return { ok: true };
  });
}

// Easy to read aloud: no 0/O, 1/I/L.
const REF_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
async function newRef(prefix, kind, tx) {
  for (;;) {
    let code = "";
    for (let i = 0; i < 6; i++) code += REF_CHARS[crypto.randomInt(REF_CHARS.length)];
    const ref = `${prefix}-${code}`;
    if (!(await tx[KINDS[kind].model].findUnique({ where: { ref }, select: { id: true } }))) return ref;
  }
}

// Orders, bookings and messages keep one name.
const asContact = ({ name, phone, email }) => ({ name, phone, email });

// Forms send a first and a last name. Older clients may still send one full name.
export function cleanContact(input) {
  const split = "firstName" in input || "lastName" in input;
  const firstName = split ? str(input.firstName, 50) : "";
  const lastName = split ? str(input.lastName, 50) : "";
  if (split) {
    check(firstName, "Please enter your first name");
    check(lastName, "Please enter your last name");
  }
  const name = split ? `${firstName} ${lastName}` : str(input.name, 100);
  const phone = str(input.phone, 30);
  const email = str(input.email, 120);
  check(name, "Please enter your name");
  check(isValidPhone(phone), "Please enter a valid phone number, for example 0788 123 456");
  check(!email || isEmail(email), "Please check your email address");
  return { name, firstName, lastName, phone, email };
}

const log = (record, text) => {
  record.history = [...(record.history || []), { at: now(), text }];
};

// ---------- Settings ----------
async function readSettings(db) {
  const saved = await db.setting.findUnique({ where: { id: 1 } });
  return { ...defaultSettings, ...(saved?.data || {}) };
}
// While a page is drawn, the layout and the page share one read (React cache lasts one request).
const cachedSettings = cache(shared(() => readSettings(prisma), "settings"));
export function getSettings(db = prisma) {
  return db === prisma ? cachedSettings() : readSettings(db);
}

export function saveSettings(input = {}) {
  return change(async (tx) => {
    const next = { ...(await getSettings(tx)) };
    const texts = {
      phone: 30, whatsapp: 30, email: 120, address: 160, landmark: 160, hours: 100, mapQuery: 160,
      announcement: 160, momoCode: 60, momoName: 100, facebook: 300, instagram: 300, tiktok: 300,
    };
    for (const [key, max] of Object.entries(texts)) if (key in input) next[key] = str(input[key], max);

    check(!next.phone || isValidPhone(next.phone), "The phone number is not valid");
    check(!next.whatsapp || isValidPhone(next.whatsapp), "The WhatsApp number is not valid");
    next.whatsapp = normalizePhone(next.whatsapp);
    check(!next.email || isEmail(next.email), "The email address is not valid");
    for (const key of ["facebook", "instagram", "tiktok"]) {
      check(!next[key] || next[key].startsWith("https://"), `The ${key} link must start with https://`);
    }
    if ("slots" in input) {
      next.slots = [...new Set(list(input.slots, 24))].sort();
      check(next.slots.length > 0, "Add at least one booking time");
      check(next.slots.every(isTime), "Booking times must look like 08:00, 14:30");
    }
    if ("blockedDates" in input) {
      next.blockedDates = [...new Set(list(input.blockedDates, 200))].sort();
      check(next.blockedDates.every(isDay), "Closed dates must look like 2027-01-01");
    }
    if ("slotCapacity" in input) {
      next.slotCapacity = Number(input.slotCapacity);
      check(Number.isInteger(next.slotCapacity) && next.slotCapacity >= 1 && next.slotCapacity <= 50, "Bookings per time must be between 1 and 50");
    }
    if ("bookingWindowDays" in input) {
      next.bookingWindowDays = Number(input.bookingWindowDays);
      check(Number.isInteger(next.bookingWindowDays) && next.bookingWindowDays >= 1 && next.bookingWindowDays <= 365, "Days open for booking must be between 1 and 365");
    }
    await tx.setting.upsert({ where: { id: 1 }, create: { id: 1, data: next }, update: { data: next } });
    return { item: next };
  });
}

// ---------- Content managed in the admin (products, services, FAQs, gallery) ----------
function cleanProduct(input) {
  const name = str(input.name, 120);
  check(name, "Name is required");
  const price = money(input.price);
  let priceMax = money(input.priceMax);
  check(price !== undefined && priceMax !== undefined, "Prices must be numbers");
  if (priceMax != null && (price == null || priceMax <= price)) priceMax = null;
  const stockQty = money(input.stockQty);
  check(stockQty !== undefined, "Stock quantity must be a number");
  const image = str(input.image, 500);
  check(!image || isImage(image), "The image must be an uploaded file or an https:// link");
  return {
    name,
    category: has(categories, input.category) ? input.category : "tables",
    price,
    priceMax,
    stockQty,
    image,
    summary: str(input.summary, 200),
    description: str(input.description, 2000),
    sizes: list(input.sizes),
    features: list(input.features),
    featured: Boolean(input.featured),
    inStock: input.inStock === undefined ? true : Boolean(input.inStock),
  };
}

function cleanService(input) {
  const name = str(input.name, 100);
  check(name, "Name is required");
  const price = money(input.price);
  check(price !== undefined, "Price must be a number");
  return {
    name,
    price,
    icon: str(input.icon, 20) || "tool",
    duration: str(input.duration, 40),
    summary: str(input.summary, 200),
    description: str(input.description, 1000),
    active: input.active === undefined ? true : Boolean(input.active),
    atShowroom: Boolean(input.atShowroom),
  };
}

function cleanFaq(input) {
  const question = str(input.question, 200);
  const answer = str(input.answer, 1500);
  check(question && answer, "Write both a question and an answer");
  return { question, answer, active: input.active === undefined ? true : Boolean(input.active) };
}

function cleanPhoto(input) {
  const image = str(input.image, 500);
  check(image && isImage(image), "Upload a photo first");
  const caption = str(input.caption, 160);
  check(caption, "Add a short description of the photo");
  return { image, caption };
}

const CONTENT = {
  products: { clean: cleanProduct, title: "name" },
  services: { clean: cleanService, title: "name" },
  faqs: { clean: cleanFaq, title: "question" },
  gallery: { clean: cleanPhoto, title: "caption" },
};

export const getProducts = cache(shared(() => all("products"), "products"));
export const getServices = cache(shared(() => all("services"), "services"));
export const getFaqs = cache(shared(() => all("faqs"), "faqs"));
export const getGallery = cache(shared(() => all("gallery"), "gallery"));
export const getProduct = async (productId) => (await getProducts()).find((p) => p.id === id(productId)) || null;

function createContent(name, input) {
  return change(async (tx) => {
    const { clean, title } = CONTENT[name];
    const { model } = KINDS[name];
    const data = clean(input);
    const base = slugify(data[title]) || crypto.randomUUID().slice(0, 8);
    let newId = base;
    while (await tx[model].findUnique({ where: { id: newId }, select: { id: true } })) newId = `${base}-${crypto.randomUUID().slice(0, 4)}`;
    return { item: plain(await tx[model].create({ data: { id: newId, ...data } })) };
  });
}

function updateContent(name, recordId, input) {
  return change(async (tx) => {
    const { model } = KINDS[name];
    const existing = await one(name, { id: id(recordId) }, tx);
    if (!existing) return { notFound: true };
    const data = CONTENT[name].clean({ ...existing, ...input });
    return { item: plain(await tx[model].update({ where: { id: existing.id }, data })) };
  });
}

// ---------- Orders ----------
const HOLDS_STOCK = ["confirmed", "preparing", "out", "completed"];

export const getOrders = () => all("orders");
export const getOrder = (orderId) => one("orders", { id: id(orderId) });

export function createOrder(input = {}, user = null) {
  return change(async (tx) => {
    const contact = cleanContact(input);
    const fulfilment = input.fulfilment === "pickup" ? "pickup" : "delivery";
    const location = str(input.location, 200);
    check(fulfilment === "pickup" || location, "Please tell us where to deliver");
    check(Array.isArray(input.items) && input.items.length > 0, "Your cart is empty");
    check(input.items.length <= 30, "Please split this into smaller orders");

    // Names and prices always come from our own product list, never the browser.
    const products = await all("products", { id: { in: input.items.map((line) => id(line?.id)) } }, tx);
    const wanted = {};
    const items = input.items.map((line, position) => {
      const product = products.find((p) => p.id === line?.id);
      check(product, "A product in your cart is no longer available. Please remove it and try again.");
      check(product.inStock, `${product.name} is out of stock`);
      const qty = Number(line.qty);
      check(Number.isInteger(qty) && qty >= 1 && qty <= 99, `Check the quantity for ${product.name}`);
      const size = str(line.size, 30);
      if (product.sizes?.length) check(product.sizes.includes(size), `Choose a size for ${product.name}`);
      wanted[product.id] = (wanted[product.id] || 0) + qty;
      if (product.stockQty != null) {
        check(wanted[product.id] <= product.stockQty, `Only ${product.stockQty} of ${product.name} available`);
      }
      return { position, productId: product.id, name: product.name, size: product.sizes?.length ? size : "", qty, unitPrice: fixedPrice(product) };
    });

    const order = await tx.order.create({
      data: {
        ref: await newRef("GMO", "orders", tx),
        userId: user?.id || null,
        ...asContact(contact),
        fulfilment,
        location: fulfilment === "pickup" ? "" : location,
        note: str(input.note, 1000),
        items: { create: items },
        deliveryFee: 0, // free in our service areas; staff can add a fee for far places before payment
        history: [{ at: now(), text: "Order received" }],
      },
      include: ORDER_ITEMS,
    });
    return { item: view("orders", order) };
  });
}

async function moveStock(tx, order, direction) {
  const products = await all("products", { id: { in: order.items.map((line) => line.productId) } }, tx);
  const changed = new Set();
  for (const line of order.items) {
    const product = products.find((p) => p.id === line.productId);
    if (!product || product.stockQty == null) continue;
    product.stockQty += direction * line.qty;
    check(product.stockQty >= 0, `Not enough stock for ${product.name}. Update its stock first.`);
    changed.add(product);
  }
  for (const p of changed) await tx.product.update({ where: { id: p.id }, data: { stockQty: p.stockQty } });
}

function setPayment(record, status, canBePaid) {
  if (!status || status === record.paymentStatus) return;
  check(has(PAYMENT_STATUSES, status), "Unknown payment status");
  if (status === "paid") {
    check(canBePaid, "Confirm it before marking it as paid");
    record.paidAt = now();
    log(record, "Payment received");
  }
  if (status === "refunded") {
    check(record.paymentStatus === "paid", "Only a paid record can be refunded");
    log(record, "Payment refunded");
  }
  // Staff looked for the MoMo payment and did not find it: the customer can send it again.
  if (status === "unpaid" && record.paymentStatus === "submitted") log(record, "Payment not found. Please check the transaction ID and send it again.");
  record.paymentStatus = status;
}

function updateOrder(orderId, input) {
  return edit("orders", { id: id(orderId) }, async (order, tx) => {
    const locked = ["paid", "refunded"].includes(order.paymentStatus);
    const amounts = () => JSON.stringify([order.items, order.deliveryFee, order.discount]);
    const before = amounts();
    if (Array.isArray(input.prices)) {
      order.items.forEach((line, i) => {
        if (!(i in input.prices)) return;
        const price = money(input.prices[i]);
        check(price !== undefined, `Check the price of ${line.name}`);
        line.unitPrice = price;
      });
    }
    if ("deliveryFee" in input) {
      const fee = money(input.deliveryFee);
      check(fee !== undefined, "The delivery fee must be a number");
      order.deliveryFee = fee;
    }
    if ("discount" in input) {
      const discount = money(input.discount);
      check(discount !== undefined, "The discount must be a number");
      order.discount = discount || 0;
    }
    const changed = before !== amounts();
    check(!(locked && changed), "Prices cannot change after payment");
    check(!changed || order.discount <= orderTotals(order).subtotal, "The discount is bigger than the order");
    if ("adminNote" in input) order.adminNote = str(input.adminNote, 2000);

    let status = input.status ?? order.status;
    check(has(ORDER_STATUSES, status), "Unknown order status");
    // A fully priced order that the customer has paid is confirmed when staff confirm the money.
    if (input.paymentStatus === "paid" && status === "new" && orderTotals(order).final) status = "confirmed";
    const holds = HOLDS_STOCK.includes(status);
    if (holds) check(orderTotals(order).final, "Set every price and the delivery fee first (0 means free delivery)");

    // Checked before any stock moves, so a refused change saves nothing.
    setPayment(order, input.paymentStatus, holds);

    if (status !== order.status) log(order, labelOf(ORDER_STATUSES, status, "customer"));
    else if (changed && status !== "new") log(order, `Total updated to ${formatRWF(orderTotals(order).total)}`);
    order.status = status;

    if (holds !== Boolean(order.stockTaken)) {
      await moveStock(tx, order, holds ? -1 : 1);
      order.stockTaken = holds;
    }
  });
}

// ---------- Bookings ----------
export const getBookings = () => all("bookings");

async function takenAt(db, date, time, ignoreId) {
  return db.booking.count({ where: { date, time, status: { not: "cancelled" }, ...(ignoreId ? { id: { not: ignoreId } } : {}) } });
}

async function slotsFor(db, date, settings) {
  const taken = await db.booking.groupBy({ by: ["time"], where: { date, status: { not: "cancelled" } }, _count: { _all: true } });
  const today = kigaliDate();
  const closed = settings.blockedDates.includes(date) || date < today || date > kigaliDate(settings.bookingWindowDays);
  return settings.slots.map((time) => {
    const past = date === today && time <= kigaliTime();
    const used = taken.find((t) => t.time === time)?._count._all || 0;
    return { time, left: closed || past ? 0 : Math.max(0, settings.slotCapacity - used) };
  });
}

export async function getAvailability(date) {
  if (!isDay(date)) return { error: "Choose a valid date" };
  const settings = await getSettings();
  return { closed: settings.blockedDates.includes(date), slots: await slotsFor(prisma, date, settings) };
}

export function createBooking(input = {}, user = null) {
  return change(async (tx) => {
    const service = await one("services", { id: id(input.serviceId) }, tx);
    check(service?.active, "Please choose a service");
    const contact = cleanContact(input);
    const location = str(input.location, 200);
    check(service.atShowroom || location, "Please tell us where to come");
    check(isDay(input.date), "Please choose a date");

    const slot = (await slotsFor(tx, input.date, await getSettings(tx))).find((s) => s.time === input.time);
    check(slot, "Please choose a time");
    check(slot.left > 0, "That time is no longer available. Please choose another one.");

    const booking = await tx.booking.create({
      data: {
        ref: await newRef("GMB", "bookings", tx),
        userId: user?.id || null,
        ...asContact(contact),
        serviceId: service.id,
        service: service.name,
        atShowroom: service.atShowroom,
        location: service.atShowroom ? "" : location,
        date: input.date,
        time: input.time,
        note: str(input.note, 1000),
        price: service.price,
        history: [{ at: now(), text: "Booking request received" }],
      },
    });
    return { item: plain(booking) };
  });
}

function updateBooking(bookingId, input) {
  return edit("bookings", { id: id(bookingId) }, async (booking, tx) => {
    const status = input.status ?? booking.status;
    const date = input.date ?? booking.date;
    const time = input.time ?? booking.time;
    check(has(BOOKING_STATUSES, status), "Unknown booking status");
    check(isDay(date) && isTime(time), "Choose a valid date and time");

    const moved = date !== booking.date || time !== booking.time;
    const reopened = booking.status === "cancelled" && status !== "cancelled";
    if (status !== "cancelled" && (moved || reopened)) {
      const { slotCapacity } = await getSettings(tx);
      check((await takenAt(tx, date, time, booking.id)) < slotCapacity, "That time is already full");
    }
    if ("price" in input) {
      const price = money(input.price);
      check(price !== undefined, "The price must be a number");
      const locked = ["paid", "refunded"].includes(booking.paymentStatus);
      check(!locked || price === booking.price, "The price cannot change after payment");
      booking.price = price;
    }
    if ("technician" in input) booking.technician = str(input.technician, 100);
    if ("adminNote" in input) booking.adminNote = str(input.adminNote, 2000);
    if (input.paymentStatus === "paid") check(booking.price != null, "Set the price before marking it as paid");
    setPayment(booking, input.paymentStatus, !["pending", "cancelled"].includes(status));
    if (moved) {
      Object.assign(booking, { date, time });
      log(booking, `Moved to ${date} at ${time}`);
    }
    if (status !== booking.status) {
      booking.status = status;
      log(booking, labelOf(BOOKING_STATUSES, status, "customer"));
    }
  });
}

// After staff change an order or booking, the customer gets an email or SMS (when set up).
const andTellCustomer = (kind, update) => async (recordId, input) => {
  const before = await one(kind, { id: id(recordId) });
  const result = await update(recordId, input);
  const notice = before && result.item && changeNotice(kind, before, result.item);
  if (notice) await tell(notice);
  return result;
};

// ---------- Tracking (needs the reference AND either the phone number or the owner's login) ----------
const refKind = (ref) => (ref.startsWith("GMO-") ? "orders" : ref.startsWith("GMB-") ? "bookings" : null);
const cleanRef = (ref) => str(ref, 20).toUpperCase().replace(/\s/g, "");
const matches = (phone, userId = "") => (r) =>
  Boolean(userId && r.userId === userId) || (Boolean(normalizePhone(phone)) && normalizePhone(r.phone) === normalizePhone(phone));

function canPay(kind, r) {
  if (!["unpaid", "submitted"].includes(r.paymentStatus) || r.status === "cancelled") return false;
  // An order whose every price is known can be paid as soon as it is sent.
  if (kind === "orders") return (HOLDS_STOCK.includes(r.status) || (r.status === "new" && orderTotals(r).final)) && orderTotals(r).total > 0;
  return r.status !== "pending" && r.price > 0;
}

const canCancel = (kind, r) =>
  r.paymentStatus === "unpaid" && (kind === "orders" ? r.status === "new" : ["pending", "confirmed"].includes(r.status));

// Only what the customer should see; private staff notes are left out.
function customerView(kind, r) {
  const base = {
    kind: kind === "orders" ? "order" : "booking",
    ref: r.ref, name: r.name, status: r.status, paymentStatus: r.paymentStatus, txId: r.txId,
    location: r.location, note: r.note, history: r.history, createdAt: r.createdAt,
    canPay: canPay(kind, r), canCancel: canCancel(kind, r),
  };
  if (kind === "orders") {
    return { ...base, fulfilment: r.fulfilment, items: r.items, deliveryFee: r.deliveryFee, totals: orderTotals(r) };
  }
  return { ...base, service: r.service, date: r.date, time: r.time, atShowroom: r.atShowroom, technician: r.technician, price: r.price };
}

export async function trackRecord(refInput, phone, userId) {
  const ref = cleanRef(refInput);
  const kind = refKind(ref);
  const record = kind && (await one(kind, { ref }));
  return record && matches(phone, userId)(record) ? { item: customerView(kind, record) } : { notFound: true };
}

export async function customerAction({ ref: refInput, phone, action, txId } = {}, userId) {
  const ref = cleanRef(refInput);
  const kind = refKind(ref);
  if (!kind) return { notFound: true };
  const result = await edit(kind, { ref }, async (r) => {
    if (action === "cancel") {
      check(canCancel(kind, r), "This can no longer be cancelled online. Please contact us.");
      r.status = "cancelled";
      log(r, "Cancelled by customer");
    } else if (action === "pay") {
      check(canPay(kind, r), "Payment is not open for this reference yet");
      const code = str(txId, 60);
      check(/^[A-Za-z0-9 ._-]{4,}$/.test(code), "Enter the transaction ID from your MoMo message");
      r.txId = code;
      r.paymentStatus = "submitted";
      log(r, "Payment details sent, waiting for our check");
    } else {
      check(false, "Unknown action");
    }
  }, matches(phone, userId));
  return result.item ? { item: customerView(kind, result.item) } : result;
}

// Everything in one customer's account, newest first.
// The customer opened My orders or My bookings: their badge goes back to zero.
export async function markSeen(userId, section) {
  const field = { orders: "ordersSeenAt", bookings: "bookingsSeenAt" }[section];
  if (!userId || !field) return;
  await prisma.user.update({ where: { id: userId }, data: { [field]: new Date() } });
}

export async function getCustomerRecords(userId) {
  if (!userId) return [];
  const [orders, bookings] = await Promise.all([all("orders", { userId }), all("bookings", { userId })]);
  return [...orders.map((r) => customerView("orders", r)), ...bookings.map((r) => customerView("bookings", r))]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Adds an earlier order or booking to an account. Phone numbers are not checked
// at sign-up, so the customer must also know the reference.
export async function claimRecord(userId, refInput, phone) {
  const ref = cleanRef(refInput);
  const kind = refKind(ref);
  if (!kind) return { notFound: true };
  return edit(kind, { ref }, (r) => {
    check(!r.userId || r.userId === userId, "This is already in another account. Please contact us.");
    r.userId = userId;
  }, matches(phone));
}

// ---------- Messages & custom table requests ----------
export const getMessages = () => all("messages");

export function createMessage(input = {}) {
  return change(async (tx) => {
    const contact = cleanContact(input);
    const type = input.type === "quote" ? "quote" : "question";
    const message = str(input.message, 1500);
    check(type === "quote" || message, "Please write your message");
    const design = {};
    if (type === "quote") {
      for (const key of ["model", "size", "felt", "system", "token", "logo"]) {
        const value = str(input.design?.[key], 80);
        if (value) design[key] = value;
      }
    }
    const item = await tx.message.create({
      data: { ...asContact(contact), type, design: type === "quote" ? design : undefined, location: str(input.location, 200), message },
    });
    return { item: view("messages", item) };
  });
}

function updateMessage(messageId, input) {
  return edit("messages", { id: id(messageId) }, (m) => {
    if ("status" in input) {
      check(has(MESSAGE_STATUSES, input.status), "Unknown status");
      m.status = input.status;
    }
    if ("note" in input) m.note = str(input.note, 1000);
  });
}

// ---------- Reviews (hidden until the admin approves them) ----------
export const getReviews = () => all("reviews");

const approvedReviews = cache(shared(() => all("reviews", { status: "approved" }), "approved-reviews"));
export async function getPublicReviews(productId) {
  const reviews = (await approvedReviews()).filter((r) => !productId || r.productId === id(productId));
  return reviews.map(({ id: reviewId, name, rating, text, productName, createdAt }) => ({ id: reviewId, name, rating, text, productName, createdAt }));
}

export function createReview(input = {}) {
  return change(async (tx) => {
    const name = str(input.name, 80);
    const text = str(input.text, 800);
    const rating = Number(input.rating);
    check(name, "Please enter your name");
    check(Number.isInteger(rating) && rating >= 1 && rating <= 5, "Please choose a rating");
    check(text.length >= 5, "Please write a few words");
    const product = input.productId ? await one("products", { id: id(String(input.productId)) }, tx) : null;
    const item = await tx.review.create({
      data: { name, rating, text, productId: product?.id || "", productName: product?.name || "" },
    });
    return { item: plain(item) };
  });
}

function updateReview(reviewId, input) {
  return edit("reviews", { id: id(reviewId) }, (r) => {
    check(["pending", "approved", "hidden"].includes(input.status), "Unknown status");
    r.status = input.status;
  });
}

// ---------- Admin API: one entry per kind of record ----------
const content = (name) => ({
  create: (input) => createContent(name, input),
  update: (recordId, input) => updateContent(name, recordId, input),
  remove: (recordId) => remove(name, recordId),
});

const onlyCancelled = (record) =>
  check(record.status === "cancelled" && record.paymentStatus !== "paid", "Cancel it first. Paid records are kept for your accounts.");

export const adminResources = {
  products: content("products"),
  services: content("services"),
  faqs: content("faqs"),
  gallery: content("gallery"),
  orders: { update: andTellCustomer("orders", updateOrder), remove: (recordId) => remove("orders", recordId, onlyCancelled) },
  bookings: { update: andTellCustomer("bookings", updateBooking), remove: (recordId) => remove("bookings", recordId, onlyCancelled) },
  messages: { update: updateMessage, remove: (recordId) => remove("messages", recordId) },
  reviews: { update: updateReview, remove: (recordId) => remove("reviews", recordId) },
};

// Work waiting for staff, for the admin menu.
export async function getCounts() {
  const [orders, bookings, messages, reviews, customers] = await Promise.all([
    prisma.order.count({ where: { OR: [{ status: "new" }, { paymentStatus: "submitted" }] } }),
    prisma.booking.count({ where: { OR: [{ status: "pending" }, { paymentStatus: "submitted" }] } }),
    prisma.message.count({ where: { status: "new" } }),
    prisma.review.count({ where: { status: "pending" } }),
    prisma.user.count({ where: { resetAskedAt: { not: null } } }),
  ]);
  return { orders, bookings, messages, reviews, customers };
}
