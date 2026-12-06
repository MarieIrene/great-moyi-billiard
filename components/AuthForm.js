"use client";
import { startTransition, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiAlertTriangle, FiCheck, FiEye, FiEyeOff } from "react-icons/fi";
import ContactFields from "./ContactFields";
import { useT } from "./Prefs";
import { send } from "@/lib/client";

// How strong a new password is, from 0 (empty) to 4.
function strength(value) {
  if (!value) return 0;
  let score = value.length >= 8 ? 1 : 0;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++;
  return Math.max(1, score);
}
const LEVELS = ["", "Weak", "Fair", "Good", "Strong"];

// Browsers fill in saved logins on their own. "on" empties anything the visitor
// did not type themselves, so login boxes always start empty.
function useNoAutofill(input, on, onClear = () => {}) {
  const clear = () => {
    const el = input.current;
    if (el && !el.dataset.typed && el.value) {
      el.value = "";
      onClear();
    }
  };
  useEffect(() => {
    if (!on) return;
    const timers = [100, 500, 1500, 3000].map((ms) => setTimeout(() => {
      if (document.activeElement !== input.current) clear();
    }, ms));
    return () => timers.forEach(clearTimeout);
  }, [on]);
  return {
    onInput: (e) => { e.currentTarget.dataset.typed = "1"; },
    // Browsers mark filled-in fields with :-webkit-autofill; the CSS starts a tiny animation we can hear.
    onAnimationStart: (e) => on && e.animationName === "autofill-seen" && clear(),
  };
}

// A text box that starts empty even when the browser has a saved login.
function FreshInput(props) {
  const input = useRef(null);
  const [locked, setLocked] = useState(true);
  const autofill = useNoAutofill(input, true);
  return <input ref={input} {...props} className="fresh-pass" readOnly={locked} onFocus={() => setLocked(false)} onPointerDown={() => setLocked(false)} {...autofill} />;
}

// "fresh": browsers must not fill in a saved password there.
// "meter" shows how strong the password is; "matches" names the field it must be equal to.
export function PasswordField({ label, name = "password", isNew = false, fresh = false, meter = false, matches = "" }) {
  const t = useT();
  const [show, setShow] = useState(false);
  const [locked, setLocked] = useState(fresh);
  const [value, setValue] = useState("");
  const [caps, setCaps] = useState(false);
  const [match, setMatch] = useState(null); // null: not checked yet
  const input = useRef(null);

  const autofill = useNoAutofill(input, fresh, () => setValue(""));

  function onInput(e) {
    const el = e.currentTarget;
    autofill.onInput(e);
    setValue(el.value);
    if (matches) {
      const other = el.form?.elements[matches]?.value || "";
      setMatch(el.value ? el.value === other : null);
    }
  }

  const onKey = (e) => setCaps(Boolean(e.getModifierState?.("CapsLock")));
  const level = meter ? strength(value) : 0;
  const shown = label || t("Password");
  return (
    <div className="password-group">
      <div className="password">
        <label>{shown}
          <input
            ref={input}
            name={name}
            type={show ? "text" : "password"}
            className={fresh ? "fresh-pass" : undefined}
            required
            minLength={isNew ? 8 : undefined}
            maxLength={100}
            autoComplete={isNew ? "new-password" : "current-password"}
            readOnly={locked}
            onFocus={() => setLocked(false)}
            onPointerDown={() => setLocked(false)}
            onInput={onInput}
            onKeyDown={onKey}
            onKeyUp={onKey}
            onBlur={() => setCaps(false)}
            // Browsers mark filled-in fields with :-webkit-autofill; the CSS starts a tiny animation we can hear.
            onAnimationStart={autofill.onAnimationStart}
            aria-describedby={`${name}-help`}
          />
        </label>
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? t("Hide password") : t("Show password")}>{show ? <FiEyeOff /> : <FiEye />}</button>
      </div>
      <div id={`${name}-help`} className="password-help" aria-live="polite">
        {caps && <span className="password-caps"><FiAlertTriangle aria-hidden="true" /> {t("Caps Lock is on")}</span>}
        {meter && value && (
          <span className={`password-meter level-${level}`}>
            <span className="password-bars" aria-hidden="true"><i /><i /><i /><i /></span>
            {t(LEVELS[level])}{value.length < 8 && ` · ${t("at least 8 characters")}`}
          </span>
        )}
        {matches && match !== null && (
          <span className={match ? "password-ok" : "password-bad"}>
            {match ? <><FiCheck aria-hidden="true" /> {t("Passwords match")}</> : t("The two passwords are not the same")}
          </span>
        )}
      </div>
    </div>
  );
}

// "mode" is login, register or staff. "next" is the page to open afterwards.
export default function AuthForm({ mode = "login", next = "" }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isNew = mode === "register";
  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    if (isNew && form.password !== form.confirm) return setError(t("The two passwords are not the same"));
    setBusy(true);
    try {
      const { confirm, ...body } = form;
      const { role } = await send(`/api/auth/${isNew ? "register" : "login"}`, { ...body, staff: mode === "staff" });
      // Customers go to their own dashboard, staff to the admin dashboard.
      const target = role === "admin" ? (mode === "staff" ? window.location.pathname : "/admin") : next || "/account";
      startTransition(() => {
        router.replace(target);
        router.refresh();
      });
    } catch (err) {
      setError(t(err.message));
      setBusy(false);
    }
  }

  return (
    <form className="form auth-form" onSubmit={onSubmit} autoComplete="off">
      {mode === "staff" ? <h1>{t("Staff login")}</h1> : (
        <nav className="auth-tabs" aria-label={t("Account")}>
          <Link href={`/login${query}`} replace aria-current={isNew ? undefined : "page"}>{t("Log in")}</Link>
          <Link href={`/register${query}`} replace aria-current={isNew ? "page" : undefined}>{t("Sign up")}</Link>
        </nav>
      )}
      {isNew && <ContactFields signUp />}
      {mode === "login" && <label>{t("Phone number or email")}<FreshInput name="login" required maxLength={120} autoComplete="username" /></label>}
      {mode === "staff" && <label>{t("Email")}<FreshInput name="login" type="email" required maxLength={120} autoComplete="username" /></label>}
      <PasswordField label={isNew ? t("Password (at least 8 characters)") : t("Password")} isNew={isNew} fresh meter={isNew} />
      {isNew && <PasswordField name="confirm" label={t("Confirm password")} isNew fresh matches="password" />}
      {mode === "login" && <Link href="/forgot-password" className="link auth-forgot">{t("Forgot your password?")}</Link>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-gold btn-lg" disabled={busy}>{busy ? <><span className="btn-spinner" aria-hidden="true" />{t("Please wait…")}</> : isNew ? t("Sign up") : t("Log in")}</button>
      {mode === "staff" && <Link href="/" className="link">{t("Back to the website")}</Link>}
      {mode !== "staff" && (
        <p className="small auth-help">
          {isNew ? t("Already have an account?") : t("New here?")}{" "}
          <Link href={`${isNew ? "/login" : "/register"}${query}`} replace className="link">{isNew ? t("Log in") : t("Sign up")}</Link>
        </p>
      )}
    </form>
  );
}
