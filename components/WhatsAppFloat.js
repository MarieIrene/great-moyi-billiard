"use client";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { useSettings } from "./Providers";
import { whatsappLink } from "@/lib/site";

// These pages have forms or buttons that the round button would cover on a phone.
const HIDDEN = ["/checkout", "/book", "/login", "/register", "/account"];

export default function WhatsAppFloat() {
  const link = whatsappLink(useSettings(), "Hello Great Moyi Billiards!");
  const pathname = usePathname();
  if (!link || HIDDEN.includes(pathname)) return null;
  return (
    <a className="wa-float" href={link} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
      <FaWhatsapp />
    </a>
  );
}
