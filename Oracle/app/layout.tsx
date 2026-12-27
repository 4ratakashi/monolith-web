import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { IBM_Plex_Mono } from "next/font/google";
import { BlogNavbar, type OracleMegaMenuData } from "@/components/layout/Navbar";
import { BlogFooter } from "@/components/layout/Footer";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { AnimationProvider } from "@/components/layout/AnimationProvider";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { getPosts, getTags } from "@/lib/api/posts";
import { getSeries } from "@/lib/api/series";
import { UI_COLOR_FALLBACKS } from "@/lib/design/tokens";
import "../styles/globals.css";

async function getOracleMegaMenuData(): Promise<OracleMegaMenuData> {
  const [postResult, seriesResult, tagsResult] = await Promise.allSettled([
    getPosts({ limit: 1, sortBy: "publishedAt", sortOrder: "desc" }),
    getSeries({ limit: 1, sortBy: "createdAt", sortOrder: "desc" }),
    getTags(),
  ]);

  const latestPost =
    postResult.status === "fulfilled" ? postResult.value.data?.[0] ?? null : null;
  const latestSeries =
    seriesResult.status === "fulfilled" ? seriesResult.value.data?.[0] ?? null : null;
  const tags =
    tagsResult.status === "fulfilled" ? (tagsResult.value.data ?? []).slice(0, 8) : [];

  return {
    latestArticle: latestPost
      ? {
          title: latestPost.title,
          slug: latestPost.slug,
          excerpt: latestPost.excerpt,
          coverImage: latestPost.coverImage,
          readTime: latestPost.readTime,
        }
      : null,
    latestSeries: latestSeries
      ? {
          title: latestSeries.title,
          slug: latestSeries.slug,
          description: latestSeries.description,
          coverImage: latestSeries.coverImage,
          totalPosts: latestSeries.totalPosts,
        }
      : null,
    topics: tags.map((tag) => ({
      slug: tag.slug,
      label: tag.label,
      count: tag.count,
    })),
  };
}

// ── Font Loaders ──────────────────────────────────────────────────────────────

const fontHeading = localFont({
  src: "../../Packages/fonts/ZZZ.ttf",
  variable: "--font-heading-loaded",
  display: "swap",
  preload: true,
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

const fontMontserrat = localFont({
  src: "../../Packages/fonts/Montserrat-VariableFont_wght.ttf",
  variable: "--font-montserrat-loaded",
  weight: "100 900",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
});

const fontBody = localFont({
  src: "../../Packages/fonts/Metropolis-Bold.woff2",
  variable: "--font-body-loaded",
  display: "swap",
  preload: true,
  fallback: ["Inter", "system-ui", "sans-serif"],
});

// next/font/google requires inline literals — arguments cannot come from an external variable.
// When wiring up Aether and Atlas, copy this block verbatim into their layout.tsx.
const fontMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-loaded",
  display: "swap",
  preload: true,
  fallback: ["JetBrains Mono", "Fira Code", "ui-monospace", "monospace"],
});

// ── Metadata ──────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: {
    default: "Oracle",
    template: "%s | Oracle",
  },
  description:
    "Tulisan, laporan, dan pemikiran dari Kairoshiki — developer & designer.",
  authors: [{ name: "Kairoshiki" }],
  creator: "Kairoshiki",
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/assets/logo/Oracle - Icon - Light.svg",
  },
};

export const viewport: Viewport = {
  themeColor: UI_COLOR_FALLBACKS.bgCanvas,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

// ── Root Layout ───────────────────────────────────────────────────────────────

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const megaMenuData = await getOracleMegaMenuData();

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${fontHeading.variable} ${fontMontserrat.variable} ${fontBody.variable} ${fontMono.variable}`}
    >
      <body>
        <LanguageProvider defaultLocale="id">
          <VisitTracker site="ORACLE" />
          <BlogNavbar megaMenuData={megaMenuData} />
          <main>
            <AnimationProvider>{children}</AnimationProvider>
          </main>
          <BlogFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
