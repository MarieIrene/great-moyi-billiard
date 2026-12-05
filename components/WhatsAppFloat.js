"use client";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { useSettings } from "./Providers";
import { useT } from "./Prefs";
import { whatsappLink } from "@/lib/site";

// These pages have forms or buttons that the round button would cover on a phone.
const HIDDEN = ["/checkout", "/book", "/login", "/register", "/account", "/forgot-password", "/reset-password"];

export default function WhatsAppFloat() {
  const t = useT();
  const link = whatsappLink(useSettings(), t("Hello Great Moyi Billiards!"));
  const pathname = usePathname();
  if (!link || HIDDEN.includes(pathname)) return null;
  return (
    <a className="wa-float" href={link} target="_blank" rel="noreferrer" aria-label={t("Chat with us on WhatsApp")}>
      <FaWhatsapp />
    </a>
  );
}
