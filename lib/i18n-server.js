// The visitor's language and theme, read from their cookies on the server.
import { cache } from "react";
import { cookies } from "next/headers";
import { LANG_COOKIE, THEME_COOKIE, pickLang, pickTheme, translator } from "./i18n";

export const getLang = cache(async () => pickLang((await cookies()).get(LANG_COOKIE)?.value));
export const getTheme = cache(async () => pickTheme((await cookies()).get(THEME_COOKIE)?.value));
export const getT = async () => translator(await getLang());
