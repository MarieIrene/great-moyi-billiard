import { Archivo } from "next/font/google";
import "./globals.css";
import "./billiards.css";
import RemoveServiceWorker from "@/components/RemoveServiceWorker";
import NavProgress from "@/components/NavProgress";
import PrefsProvider from "@/components/Prefs";
import { getLang, getTheme } from "@/lib/i18n-server";
import { PAPER, site } from "@/lib/site";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"] });

export const metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.shortName}: pool tables and billiards in Rwanda`,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  openGraph: { title: site.name, description: site.description, type: "website", locale: "en_RW", siteName: site.shortName },
};

export async function generateViewport() {
  return { themeColor: (await getTheme()) === "dark" ? "#121110" : PAPER };
}

export default async function RootLayout({ children }) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()]);
  return (
    <html lang={lang} data-theme={theme} className={archivo.variable} data-scroll-behavior="smooth">
      <body>
        <RemoveServiceWorker />
        <NavProgress />
        <PrefsProvider lang={lang}>{children}</PrefsProvider>
      </body>
    </html>
  );
}
