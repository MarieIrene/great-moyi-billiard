// Sends emails when an email account is set in .env (SMTP_HOST and the others).
// Without it, password links are sent by staff from Admin → Customers.
import nodemailer from "nodemailer";

export const mailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

let transport;
export function sendMail({ to, subject, text }) {
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  return transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
}
