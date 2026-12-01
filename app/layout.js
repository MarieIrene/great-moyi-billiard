import { Archivo } from "next/font/google";
import "./globals.css";
import "./billiards.css";
import { PwaSetup } from "@/components/InstallApp";
import { PRIMARY, site } from "@/lib/site";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"] });

export const metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.shortName}: pool tables and billiards in Rwanda`,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  appleWebApp: { capable: true, title: "Moyi Billiards", statusBarStyle: "black" },
  openGraph: { title: site.name, description: site.description, type: "website", locale: "en_RW", siteName: site.shortName },
};

export const viewport = { themeColor: PRIMARY };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={archivo.variable} data-scroll-behavior="smooth">
      <body>
        <PwaSetup />
        {children}
      </body>
    </html>
  );
}
