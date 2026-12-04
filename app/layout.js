import { Archivo } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import "./billiards.css";
import { PwaSetup } from "@/components/InstallApp";
import NavProgress from "@/components/NavProgress";
import { KEEP_PROMPT } from "@/lib/pwa";
import { PAPER, site } from "@/lib/site";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"] });

export const metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.shortName}: pool tables and billiards in Rwanda`,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  appleWebApp: { capable: true, title: "Moyi Billiards", statusBarStyle: "default" },
  openGraph: { title: site.name, description: site.description, type: "website", locale: "en_RW", siteName: site.shortName },
};

export const viewport = { themeColor: PAPER };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={archivo.variable} data-scroll-behavior="smooth">
      <body>
        <Script id="keep-install-prompt" strategy="beforeInteractive">{KEEP_PROMPT}</Script>
        <PwaSetup />
        <NavProgress />
        {children}
      </body>
    </html>
  );
}
