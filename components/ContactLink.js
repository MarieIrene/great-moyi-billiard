"use client";
import Link from "next/link";
import { FiMessageCircle } from "react-icons/fi";
import { useT } from "./Prefs";

// The "Contact us" button used around the site: it opens the contact page,
// where people can call, write or send the form.
export default function ContactLink({ className = "btn btn-line", children }) {
  const t = useT();
  return (
    <Link href="/contact" className={className}>
      <FiMessageCircle aria-hidden="true" /> {children ?? t("Contact us")}
    </Link>
  );
}
