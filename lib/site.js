// The two brand colours. They match --primary and --secondary in globals.css.
export const PRIMARY = "#101820";
export const SECONDARY = "#e5b80b";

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
