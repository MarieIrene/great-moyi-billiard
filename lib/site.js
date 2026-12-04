// Brand colours. They match the variables at the top of app/globals.css.
export const PRIMARY = "#202020"; // dark gray: text, and the pool table's charcoal
export const SECONDARY = "#E1A63E"; // gold
export const GOLD_DARK = "#C98A2B";
export const GOLD_LIGHT = "#F9D271";
export const CHAMPAGNE = "#F1C053";
export const GOLD_INK = "#8A5A12"; // gold that stays readable as small text on white
export const PAPER = "#FFFFFF";
export const SOFT = "#F8F6F1";

// Fixed brand details. Everything the company may want to change later
// (phone, address, MoMo code, booking hours…) lives in Admin → Settings.
export const site = {
  name: "THE GREAT MOYI BILLIARDS LTD",
  shortName: "Great Moyi Billiards",
  description:
    "THE GREAT MOYI BILLIARDS LTD sells pool tables, Smart Pooltables, coin and Mobile Money systems and sports equipment in Rwanda, with delivery, installation, repair and renovation. Open 24 hours in Kigali.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
};

// Used until the company saves its own values in Admin → Settings.
export const defaultSettings = {
  phone: "+250 790 194 868",
  whatsapp: "250790194868",
  email: "",
  address: "Kumuhima, Gasabo, Kigali",
  landmark: "Near Flashier / Kanombe",
  hours: "Open 24 hours, every day",
  mapQuery: "Kanombe, Kigali, Rwanda",
  announcement: "Free delivery and installation in our service areas",
  momoCode: "",
  momoName: "",
  facebook: "",
  instagram: "",
  tiktok: "",
  requireLogin: true,
  slots: ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"],
  slotCapacity: 2,
  bookingWindowDays: 60,
  blockedDates: [],
};

export const categories = [
  { id: "tables", label: "Pool tables" },
  { id: "machines", label: "Coin & cashless systems" },
  { id: "accessories", label: "Accessories" },
];

export function whatsappLink(settings, text) {
  const digits = (settings?.whatsapp || "").replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone) {
  return phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;
}
