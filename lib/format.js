export function formatRWF(n) {
  return `${new Intl.NumberFormat("en-US").format(n)} RWF`;
}

// Empty when no price is set yet: nothing is shown until the team adds one.
export function priceLabel(p) {
  if (p.price == null || p.price === "") return "";
  if (p.priceMax) return `${formatRWF(p.price)} – ${formatRWF(p.priceMax)}`;
  return formatRWF(p.price);
}

// A product only has a fixed price when there is one number, not a range.
export function fixedPrice(p) {
  return p.price != null && p.price !== "" && !p.priceMax ? p.price : null;
}

export const isAvailable = (p) => p.inStock && (p.stockQty == null || p.stockQty > 0);

// Puts sizes such as 1.3m and 1.35m in real size order.
export const bySize = (a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b);

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

// Digits only, with Rwandan local numbers (07…) turned into 2507….
export function normalizePhone(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("0")) d = `250${d.slice(1)}`;
  if (d.length === 9 && d.startsWith("7")) d = `250${d}`;
  return d;
}

export function isValidPhone(phone) {
  if (!/^[+\d][\d\s()-]*$/.test(String(phone || "").trim())) return false;
  const d = normalizePhone(phone);
  if (d.startsWith("250")) return /^2507\d{8}$/.test(d);
  return /^[1-9]\d{8,14}$/.test(d);
}

const TZ = "Africa/Kigali";

// A day in Kigali as YYYY-MM-DD: today by default, optionally shifted.
export function kigaliDate(offsetDays = 0, from = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(from + offsetDays * 86400000)
  );
}

export function kigaliTime() {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
}

// For plain YYYY-MM-DD values (booking dates).
const dateLocale = (lang) => (lang === "rw" ? "rw-RW" : "en-GB");

export function formatDay(ymd, options = { weekday: "short", day: "numeric", month: "short", year: "numeric" }, lang = "en") {
  return new Intl.DateTimeFormat(dateLocale(lang), { timeZone: "UTC", ...options }).format(new Date(`${ymd}T00:00:00Z`));
}

// For full timestamps.
export function formatWhen(iso, lang = "en") {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(iso));
}

// The MTN MoMo code a phone dials to pay: send money to a number (*182*1*1#)
// or pay a merchant code (*182*8*1#), with the amount filled in. Null if unknown.
export function momoDial(momoCode, amount) {
  const digits = String(momoCode || "").replace(/\D/g, "");
  const sum = Math.round(Number(amount) || 0);
  if (!digits || sum <= 0) return null;
  const phone = normalizePhone(momoCode);
  if (/^2507\d{8}$/.test(phone)) return `*182*1*1*0${phone.slice(3)}*${sum}#`;
  if (/^\d{4,8}$/.test(digits)) return `*182*8*1*${digits}*${sum}#`;
  return null;
}
