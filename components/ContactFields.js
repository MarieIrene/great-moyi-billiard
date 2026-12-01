"use client";
import { useUser } from "./Providers";

// Name, phone and email, shared by every public form. Filled in for logged-in customers.
export default function ContactFields({ email = true }) {
  const user = useUser();
  const phone = user?.phone ? `+${user.phone}` : "";
  return (
    <>
      <div className="form-row">
        <label>Full name<input name="name" required maxLength={100} defaultValue={user?.name} autoComplete="name" /></label>
        <label>Phone number<input name="phone" type="tel" required maxLength={30} defaultValue={phone} autoComplete="tel" placeholder="0788 123 456" /></label>
      </div>
      {email && <label>Email (optional)<input name="email" type="email" maxLength={120} defaultValue={user?.email} autoComplete="email" /></label>}
      <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    </>
  );
}
