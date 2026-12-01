"use client";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { useSettings } from "./Providers";
import { whatsappLink } from "@/lib/site";

// Opens WhatsApp when a number is set in Admin → Settings, otherwise the contact page.
export default function ContactLink({ text, className = "btn btn-line", children = "Ask on WhatsApp" }) {
  const link = whatsappLink(useSettings(), text);
  if (!link) return <Link href="/contact" className={className}>Contact us</Link>;
  return (
    <a href={link} className={className} target="_blank" rel="noreferrer">
      <FaWhatsapp /> {children}
    </a>
  );
}
