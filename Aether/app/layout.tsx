import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getTranslations } from "next-intl/server";
import { Providers } from "@/components/providers";
import "../styles/globals.css";

// ── Local Font Loaders ────────────────────────────────────────────────────────

/**
 * ZZZ — font heading bold/condensed (ZZZ.ttf)
 * Dipakai untuk semua judul, hero headline, dan elemen display
 */
const fontHeading = localFont({
  src: "../../Packages/fonts/ZZZ.ttf",
  variable: "--font-heading-loaded",
  display: "swap",
  preload: true,
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

/**
 * Metropolis Bold — font body clean (Metropolis-Bold.woff2)
 * Dipakai untuk body text, label, dan elemen UI umum
 */
const fontBody = localFont({
  src: "../../Packages/fonts/Metropolis-Bold.woff2",
  variable: "--font-body-loaded",
  display: "swap",
  preload: true,
  fallback: ["Inter", "system-ui", "sans-serif"],
});

/**
 * Montserrat Variable — font display/supporting (Montserrat-VariableFont_wght.ttf)
 * Menetapkan --font-montserrat-loaded sehingga --font-display di theme.css ter-resolve
 * ke Montserrat, bukan fallback.
 */
const fontMontserrat = localFont({
  src: "../../Packages/fonts/Montserrat-VariableFont_wght.ttf",
  variable: "--font-montserrat-loaded",
  display: "swap",
  preload: false,
  fallback: ["Montserrat", "Inter", "system-ui", "sans-serif"],
});

// ── Metadata ──────────────────────────────────────────────────────────────────

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home.intro");
  const statement = t("statement");

  return {
    title: "Aether",
    description:
      "Terminal akses ke portofolio Kairoshi — developer & designer yang membangun sistem presisi dengan estetika taktis.",
    keywords: [
      "portfolio",
      "developer",
      "fullstack",
      "react",
      "nextjs",
      "design",
      "kairoshi",
    ],
    authors: [{ name: "Kairoshi" }],
    creator: "Kairoshi",
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: "AETHER",
      title: "Aether",
      description: statement,
    },
    twitter: {
      card: "summary_large_image",
      title: "Aether",
      description: statement,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#111216",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

// ── Root Layout ───────────────────────────────────────────────────────────────

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${fontHeading.variable} ${fontBody.variable} ${fontMontserrat.variable}`}
    >
      <body className="bg-[#111216] text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
