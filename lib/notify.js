// Tells customers what happened, by email and by SMS, when those are set up in .env.
// Email needs SMTP_HOST and SMTP_FROM (see lib/mail.js). SMS uses Africa's Talking
// and needs SMS_USERNAME and SMS_API_KEY (SMS_SENDER_ID is optional).
// Without them nothing is sent and staff use the WhatsApp "Send update" button.
import { mailConfigured, sendMail } from "./mail";
import { formatDay, formatRWF, normalizePhone } from "./format";
import { site } from "./site";
import { BOOKING_STATUSES, ORDER_STATUSES, labelOf, orderTotals } from "./workflow";

export const smsConfigured = () => Boolean(process.env.SMS_USERNAME && process.env.SMS_API_KEY);

export async function sendSms(phone, message) {
  const digits = normalizePhone(phone);
  if (!smsConfigured() || !digits) return false;
  const username = process.env.SMS_USERNAME;
  const host = username === "sandbox" ? "api.sandbox.africastalking.com" : "api.africastalking.com";
  const body = new URLSearchParams({ username, to: `+${digits}`, message });
  if (process.env.SMS_SENDER_ID) body.set("from", process.env.SMS_SENDER_ID);
  const res = await fetch(`https://${host}/version1/messaging`, {
    method: "POST",
    headers: { apiKey: process.env.SMS_API_KEY, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`SMS refused (${res.status})`);
  return true;
}

// Never lets a failed email or SMS undo the work: it is only logged.
export async function tell({ phone, email, subject, text, sms = text }) {
  const jobs = [];
  if (email && mailConfigured()) jobs.push(sendMail({ to: email, subject, text }).catch((e) => console.error("Email not sent:", e.message)));
  if (phone && smsConfigured()) jobs.push(sendSms(phone, sms).catch((e) => console.error("SMS not sent:", e.message)));
  await Promise.all(jobs);
}

const trackLink = (ref) => `${site.url}/book?tab=track&ref=${ref}`;

// The message for a change staff made to an order or booking, or null when the customer needs no message.
export function changeNotice(kind, before, after) {
  const isOrder = kind === "orders";
  const what = isOrder ? `order ${after.ref}` : `booking ${after.ref} (${after.service})`;
  const lines = [];

  if (after.status !== before.status) {
    lines.push(`Your ${what} is now: ${labelOf(isOrder ? ORDER_STATUSES : BOOKING_STATUSES, after.status, "customer")}.`);
    if (!isOrder && ["confirmed"].includes(after.status)) lines.push(`Date: ${formatDay(after.date)} at ${after.time}.`);
  } else if (!isOrder && (after.date !== before.date || after.time !== before.time)) {
    lines.push(`Your ${what} has moved to ${formatDay(after.date)} at ${after.time}.`);
  }
  if (after.paymentStatus !== before.paymentStatus) {
    if (after.paymentStatus === "paid") lines.push(`We received your payment for ${what}. Thank you.`);
    if (after.paymentStatus === "unpaid" && before.paymentStatus === "submitted") lines.push(`We could not find your MoMo payment for ${what}. Please check the transaction ID and send it again.`);
    if (after.paymentStatus === "refunded") lines.push(`Your payment for ${what} has been refunded.`);
  }
  if (!lines.length) return null;

  const amount = isOrder ? (orderTotals(after).final ? orderTotals(after).total : null) : after.price;
  const unpaid = after.paymentStatus === "unpaid" && after.status !== "cancelled" && amount > 0;
  if (unpaid && after.status !== "new" && after.status !== "pending") lines.push(`To pay: ${formatRWF(amount)}. You can pay with MoMo on your ${isOrder ? "order" : "booking"} page.`);

  const text = `${lines.join(" ")}\n\nSee it here: ${trackLink(after.ref)}`;
  return {
    phone: after.phone,
    email: after.email,
    subject: `Great Moyi Billiards: ${isOrder ? "order" : "booking"} ${after.ref}`,
    text: `Hello ${after.name},\n\n${text}\n\nGreat Moyi Billiards`,
    sms: `Great Moyi Billiards: ${text}`,
  };
}
