// Business rules for every record on the platform.
// Reading and writing files is handled by ./store.
import crypto from "crypto";
import { readJson, writeJson, serialize } from "./store";
import { slugify, normalizePhone, isValidPhone, fixedPrice, kigaliDate, kigaliTime, formatRWF } from "./format";
import { defaultSettings, categories } from "./site";
import { seedServices, seedFaqs } from "./seed";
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

function isDay(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

// Empty → null, a valid amount → whole number, anything else → undefined.
function money(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[\s,]/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= 1e10 ? Math.round(n) : undefined;
}

class Invalid extends Error {}
export const check = (ok, message) => {
  if (!ok) throw new Invalid(message);
};

// Runs a change on its own and turns validation problems into { error }.
export function change(fn) {
  return serialize(async () => {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof Invalid) return { error: err.message };
      throw err;
    }
  });
}

// Easy to read aloud: no 0/O, 1/I/L.
const REF_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function newRef(prefix, existing) {
  for (;;) {
    let code = "";
    for (let i = 0; i < 6; i++) code += REF_CHARS[crypto.randomInt(REF_CHARS.length)];
    const ref = `${prefix}-${code}`;
    if (!existing.some((r) => r.ref === ref)) return ref;
  }
}

export function cleanContact(input) {
  const name = str(input.name, 100);
  const phone = str(input.phone, 30);
  const email = str(input.email, 120);
  check(name, "Please enter your name");
  check(isValidPhone(phone), "Please enter a valid phone number, for example 0788 123 456");
  check(!email || isEmail(email), "Please check your email address");
  return { name, phone, email };
}

// ---------- Settings ----------
export async function getSettings() {
  const saved = await readJson("settings", {});
  return { ...defaultSettings, ...saved };
}

export function saveSettings(input = {}) {
  return change(async () => {
    const next = { ...(await getSettings()) };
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
    if ("requireLogin" in input) next.requireLogin = input.requireLogin === true;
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
    await writeJson("settings", next);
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
  products: { seed: [], clean: cleanProduct, title: "name" },
  services: { seed: seedServices, clean: cleanService, title: "name" },
  faqs: { seed: seedFaqs, clean: cleanFaq, title: "question" },
  gallery: { seed: [], clean: cleanPhoto, title: "caption" },
};

export const load = (name) => readJson(name, CONTENT[name]?.seed || []);

export const getProducts = () => load("products");
export const getServices = () => load("services");
export const getFaqs = () => load("faqs");
export const getGallery = () => load("gallery");

export async function getProduct(id) {
  return (await getProducts()).find((p) => p.id === id) || null;
}

function createContent(name, input) {
  return change(async () => {
    const { clean, title } = CONTENT[name];
    const data = clean(input);
    const items = await load(name);
    const base = slugify(data[title]) || crypto.randomUUID().slice(0, 8);
    let id = base;
    while (items.some((i) => i.id === id)) id = `${base}-${crypto.randomUUID().slice(0, 4)}`;
    const item = { id, ...data, createdAt: now() };
    if (name === "gallery") items.unshift(item);
    else items.push(item);
    await writeJson(name, items);
    return { item };
  });
}

function updateContent(name, id, input) {
  return change(async () => {
    const items = await load(name);
    const i = items.findIndex((x) => x.id === id);
    if (i < 0) return { notFound: true };
    items[i] = { ...items[i], ...CONTENT[name].clean({ ...items[i], ...input }), updatedAt: now() };
    await writeJson(name, items);
    return { item: items[i] };
  });
}

// Changes one record inside a collection. Nothing is saved if a check fails.
export function edit(name, find, fn) {
  return change(async () => {
    const items = await load(name);
    const item = items.find(find);
    if (!item) return { notFound: true };
    await fn(item, items);
    item.updatedAt = now();
    await writeJson(name, items);
    return { item };
  });
}

function remove(name, id, guard) {
  return change(async () => {
    const items = await load(name);
    const item = items.find((x) => x.id === id);
    if (!item) return { notFound: true };
    guard?.(item);
    await writeJson(name, items.filter((x) => x.id !== id));
    return { ok: true };
  });
}

// ---------- Orders ----------
const HOLDS_STOCK = ["confirmed", "preparing", "out", "completed"];
const log = (record, text) => record.history.push({ at: now(), text });

export const getOrders = () => load("orders");

export function createOrder(input = {}, user = null) {
  return change(async () => {
    const contact = cleanContact(input);
    const fulfilment = input.fulfilment === "pickup" ? "pickup" : "delivery";
    const location = str(input.location, 200);
    check(fulfilment === "pickup" || location, "Please tell us where to deliver");
    check(Array.isArray(input.items) && input.items.length > 0, "Your cart is empty");
    check(input.items.length <= 30, "Please split this into smaller orders");

    // Names and prices always come from our own product list, never the browser.
    const products = await getProducts();
    const wanted = {};
    const items = input.items.map((line) => {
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
      return { productId: product.id, name: product.name, size: product.sizes?.length ? size : "", qty, unitPrice: fixedPrice(product) };
    });

    const orders = await load("orders");
    const order = {
      id: crypto.randomUUID(),
      ref: newRef("GMO", orders),
      userId: user?.id || "",
      ...contact,
      fulfilment,
      location: fulfilment === "pickup" ? "" : location,
      note: str(input.note, 1000),
      items,
      deliveryFee: fulfilment === "pickup" ? 0 : null,
      discount: 0,
      status: "new",
      paymentStatus: "unpaid",
      txId: "",
      adminNote: "",
      stockTaken: false,
      history: [],
      createdAt: now(),
    };
    log(order, "Order received");
    orders.unshift(order);
    await writeJson("orders", orders);
    return { item: order };
  });
}

async function moveStock(order, direction) {
  const products = await getProducts();
  for (const line of order.items) {
    const product = products.find((p) => p.id === line.productId);
    if (!product || product.stockQty == null) continue;
    product.stockQty += direction * line.qty;
    check(product.stockQty >= 0, `Not enough stock for ${product.name}. Update its stock first.`);
  }
  await writeJson("products", products);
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
  record.paymentStatus = status;
}

function updateOrder(id, input) {
  return edit("orders", (o) => o.id === id, async (order) => {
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

    const status = input.status ?? order.status;
    check(has(ORDER_STATUSES, status), "Unknown order status");
    const holds = HOLDS_STOCK.includes(status);
    if (holds) check(orderTotals(order).final, "Set every price and the delivery fee first (0 means free delivery)");

    // Checked before any stock moves, so a refused change saves nothing.
    setPayment(order, input.paymentStatus, holds);

    if (status !== order.status) log(order, labelOf(ORDER_STATUSES, status, "customer"));
    else if (changed && status !== "new") log(order, `Total updated to ${formatRWF(orderTotals(order).total)}`);
    order.status = status;

    if (holds !== Boolean(order.stockTaken)) {
      await moveStock(order, holds ? -1 : 1);
      order.stockTaken = holds;
    }
  });
}

// ---------- Bookings ----------
export const getBookings = () => load("bookings");

const takenAt = (bookings, date, time, ignoreId) =>
  bookings.filter((b) => b.id !== ignoreId && b.date === date && b.time === time && b.status !== "cancelled").length;

function slotsFor(date, settings, bookings) {
  const today = kigaliDate();
  const closed = settings.blockedDates.includes(date) || date < today || date > kigaliDate(settings.bookingWindowDays);
  return settings.slots.map((time) => {
    const past = date === today && time <= kigaliTime();
    return { time, left: closed || past ? 0 : Math.max(0, settings.slotCapacity - takenAt(bookings, date, time)) };
  });
}

export async function getAvailability(date) {
  if (!isDay(date)) return { error: "Choose a valid date" };
  const [settings, bookings] = await Promise.all([getSettings(), getBookings()]);
  return { closed: settings.blockedDates.includes(date), slots: slotsFor(date, settings, bookings) };
}

export function createBooking(input = {}, user = null) {
  return change(async () => {
    const service = (await getServices()).find((s) => s.id === input.serviceId && s.active);
    check(service, "Please choose a service");
    const contact = cleanContact(input);
    const location = str(input.location, 200);
    check(service.atShowroom || location, "Please tell us where to come");
    check(isDay(input.date), "Please choose a date");

    const [settings, bookings] = await Promise.all([getSettings(), getBookings()]);
    const slot = slotsFor(input.date, settings, bookings).find((s) => s.time === input.time);
    check(slot, "Please choose a time");
    check(slot.left > 0, "That time is no longer available. Please choose another one.");

    const booking = {
      id: crypto.randomUUID(),
      ref: newRef("GMB", bookings),
      userId: user?.id || "",
      ...contact,
      serviceId: service.id,
      service: service.name,
      atShowroom: service.atShowroom,
      location: service.atShowroom ? "" : location,
      date: input.date,
      time: input.time,
      note: str(input.note, 1000),
      price: service.price,
      status: "pending",
      paymentStatus: "unpaid",
      txId: "",
      technician: "",
      adminNote: "",
      history: [],
      createdAt: now(),
    };
    log(booking, "Booking request received");
    bookings.unshift(booking);
    await writeJson("bookings", bookings);
    return { item: booking };
  });
}

function updateBooking(id, input) {
  return edit("bookings", (b) => b.id === id, async (booking, bookings) => {
    const status = input.status ?? booking.status;
    const date = input.date ?? booking.date;
    const time = input.time ?? booking.time;
    check(has(BOOKING_STATUSES, status), "Unknown booking status");
    check(isDay(date) && isTime(time), "Choose a valid date and time");

    const moved = date !== booking.date || time !== booking.time;
    const reopened = booking.status === "cancelled" && status !== "cancelled";
    if (status !== "cancelled" && (moved || reopened)) {
      const { slotCapacity } = await getSettings();
      check(takenAt(bookings, date, time, id) < slotCapacity, "That time is already full");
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

// ---------- Tracking (needs the reference AND either the phone number or the owner's login) ----------
const refKind = (ref) => (ref.startsWith("GMO-") ? "orders" : ref.startsWith("GMB-") ? "bookings" : null);
const cleanRef = (ref) => str(ref, 20).toUpperCase().replace(/\s/g, "");
const matches = (ref, phone, userId = "") => (r) =>
  r.ref === ref && ((userId && r.userId === userId) || normalizePhone(r.phone) === normalizePhone(phone));

function canPay(kind, r) {
  if (!["unpaid", "submitted"].includes(r.paymentStatus) || r.status === "cancelled") return false;
  if (kind === "orders") return HOLDS_STOCK.includes(r.status) && orderTotals(r).total > 0;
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
  const record = kind && (await load(kind)).find(matches(ref, phone, userId));
  return record ? { item: customerView(kind, record) } : { notFound: true };
}

export async function customerAction({ ref: refInput, phone, action, txId } = {}, userId) {
  const ref = cleanRef(refInput);
  const kind = refKind(ref);
  if (!kind) return { notFound: true };
  const result = await edit(kind, matches(ref, phone, userId), async (r) => {
    if (action === "cancel") {
      check(canCancel(kind, r), "This can no longer be cancelled online. Please contact us.");
      r.status = "cancelled";
      log(r, "Cancelled by customer");
    } else if (action === "pay") {
      check(canPay(kind, r), "Payment is not open for this reference yet");
      const id = str(txId, 60);
      check(/^[A-Za-z0-9 ._-]{4,}$/.test(id), "Enter the transaction ID from your MoMo message");
      r.txId = id;
      r.paymentStatus = "submitted";
      log(r, "Payment details sent, waiting for our check");
    } else {
      check(false, "Unknown action");
    }
  });
  return result.item ? { item: customerView(kind, result.item) } : result;
}

// Everything in one customer's account, newest first.
export async function getCustomerRecords(userId) {
  const [orders, bookings] = await Promise.all([getOrders(), getBookings()]);
  return [...orders.map((r) => ["orders", r]), ...bookings.map((r) => ["bookings", r])]
    .filter(([, r]) => r.userId === userId)
    .map(([kind, r]) => customerView(kind, r))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Adds an earlier order or booking to an account. Phone numbers are not checked
// at sign-up, so a matching phone number alone is never enough.
export async function claimRecord(userId, refInput, phone) {
  const ref = cleanRef(refInput);
  const kind = refKind(ref);
  if (!kind) return { notFound: true };
  return edit(kind, matches(ref, phone), (r) => {
    check(!r.userId || r.userId === userId, "This is already in another account. Please contact us.");
    r.userId = userId;
  });
}

// ---------- Messages & custom table requests ----------
export const getMessages = () => load("inquiries");

export function createMessage(input = {}) {
  return change(async () => {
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
    const item = {
      id: crypto.randomUUID(),
      ...contact,
      type,
      ...(type === "quote" ? { design } : {}),
      location: str(input.location, 200),
      message,
      status: "new",
      note: "",
      createdAt: now(),
    };
    const items = await load("inquiries");
    items.unshift(item);
    await writeJson("inquiries", items);
    return { item };
  });
}

function updateMessage(id, input) {
  return edit("inquiries", (m) => m.id === id, (m) => {
    if ("status" in input) {
      check(has(MESSAGE_STATUSES, input.status), "Unknown status");
      m.status = input.status;
    }
    if ("note" in input) m.note = str(input.note, 1000);
  });
}

// ---------- Reviews (hidden until the admin approves them) ----------
export const getReviews = () => load("reviews");

export async function getPublicReviews(productId) {
  return (await getReviews())
    .filter((r) => r.status === "approved" && (!productId || r.productId === productId))
    .map(({ id, name, rating, text, productName, createdAt }) => ({ id, name, rating, text, productName, createdAt }));
}

export function createReview(input = {}) {
  return change(async () => {
    const name = str(input.name, 80);
    const text = str(input.text, 800);
    const rating = Number(input.rating);
    check(name, "Please enter your name");
    check(Number.isInteger(rating) && rating >= 1 && rating <= 5, "Please choose a rating");
    check(text.length >= 5, "Please write a few words");
    const product = input.productId ? await getProduct(String(input.productId)) : null;
    const item = {
      id: crypto.randomUUID(),
      name,
      rating,
      text,
      productId: product?.id || "",
      productName: product?.name || "",
      status: "pending",
      createdAt: now(),
    };
    const items = await load("reviews");
    items.unshift(item);
    await writeJson("reviews", items);
    return { item };
  });
}

function updateReview(id, input) {
  return edit("reviews", (r) => r.id === id, (r) => {
    check(["pending", "approved", "hidden"].includes(input.status), "Unknown status");
    r.status = input.status;
  });
}

// ---------- Admin API: one entry per kind of record ----------
const content = (name) => ({
  create: (input) => createContent(name, input),
  update: (id, input) => updateContent(name, id, input),
  remove: (id) => remove(name, id),
});

const onlyCancelled = (record) =>
  check(record.status === "cancelled" && record.paymentStatus !== "paid", "Cancel it first. Paid records are kept for your accounts.");

export const adminResources = {
  products: content("products"),
  services: content("services"),
  faqs: content("faqs"),
  gallery: content("gallery"),
  orders: { update: updateOrder, remove: (id) => remove("orders", id, onlyCancelled) },
  bookings: { update: updateBooking, remove: (id) => remove("bookings", id, onlyCancelled) },
  messages: { update: updateMessage, remove: (id) => remove("inquiries", id) },
  reviews: { update: updateReview, remove: (id) => remove("reviews", id) },
};
