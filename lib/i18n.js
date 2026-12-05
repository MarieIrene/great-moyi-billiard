// English and Kinyarwanda. English text is the key, so anything not yet
// translated simply stays in English.
import rw from "./i18n-rw";

export const LANG_COOKIE = "moyi_lang";
export const THEME_COOKIE = "moyi_theme";
export const LANGS = [
  { id: "en", short: "EN", name: "English" },
  { id: "rw", short: "RW", name: "Kinyarwanda" },
];
export const pickLang = (v) => (v === "rw" ? "rw" : "en");
export const pickTheme = (v) => (v === "dark" ? "dark" : "light");

// t("Hello {name}", { name: "Aline" })
export function translator(lang) {
  const dict = lang === "rw" ? rw : null;
  return (text, vars) => {
    let out = (dict && dict[text]) || text;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return out;
  };
}

// Dates and money in the chosen language.
export const localeOf = (lang) => (lang === "rw" ? "rw-RW" : "en-RW");
