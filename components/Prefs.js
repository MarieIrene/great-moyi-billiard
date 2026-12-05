"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiMoon, FiSun } from "react-icons/fi";
import { LANGS, LANG_COOKIE, THEME_COOKIE, translator } from "@/lib/i18n";

const PrefsContext = createContext({ lang: "en", t: translator("en"), setLang() {} });
export const usePrefs = () => useContext(PrefsContext);
export const useT = () => useContext(PrefsContext).t;
export const useLang = () => useContext(PrefsContext).lang;

const remember = (name, value) => {
  document.cookie = `${name}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
};

export default function PrefsProvider({ lang: initial, children }) {
  const router = useRouter();
  const [lang, setLangState] = useState(initial);
  const [switching, startTransition] = useTransition();
  useEffect(() => setLangState(initial), [initial]);
  // While the server-drawn text is on its way, the page fades a little (see globals.css).
  useEffect(() => {
    document.documentElement.toggleAttribute("data-switching", switching);
  }, [switching]);

  // The buttons and menus change at once; pages drawn on the server follow a moment later.
  const setLang = useCallback((next) => {
    remember(LANG_COOKIE, next);
    document.documentElement.lang = next;
    setLangState(next);
    startTransition(() => router.refresh());
  }, [router, startTransition]);

  const value = useMemo(() => ({ lang, t: translator(lang), setLang }), [lang, setLang]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function LanguageSwitch() {
  const { lang, setLang, t } = usePrefs();
  return (
    <div className="lang-switch" role="group" aria-label={t("Language")}>
      {LANGS.map((l) => (
        <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} title={l.name} onClick={() => lang !== l.id && setLang(l.id)}>
          {l.short}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  const t = useT();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    remember(THEME_COOKIE, next);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#121110" : "#FFFFFF");
    setDark(!dark);
  }
  const label = dark ? t("Light mode") : t("Dark mode");
  return (
    <button type="button" className="theme-btn" onClick={toggle} aria-label={label} title={label}>
      {dark ? <FiSun /> : <FiMoon />}
    </button>
  );
}
