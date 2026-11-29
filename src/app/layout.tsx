import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://www.massescoalitionfornigeria.com"),
  title: { default: "Masses Coalition of Nigeria | Independent News", template: "%s | Masses Coalition of Nigeria" },
  description: "Independent Nigerian journalism, original reporting and public-interest stories.",
  openGraph: { type: "website", siteName: "Masses Coalition of Nigeria", title: "Masses Coalition of Nigeria", description: "Independent Nigerian journalism and public-interest reporting." },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon-64.png", type: "image/png", sizes: "64x64" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" }
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }]
  },
  robots: { index: true, follow: true }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-NG"><body>{children}</body></html>;
}
