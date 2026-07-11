import type { Metadata } from "next";
import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";
import "@fontsource/libre-caslon-text/400.css";
import "@fontsource/libre-caslon-text/700.css";
import "./globals.css";
import "./editorial.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getWebConfig } from "@/api";
import { assetUrl } from "@/lib/assets";
import GlobalExperience from "@/components/GlobalExperience";
import MotionShell from "@/components/MotionShell";

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const webRes = await getWebConfig();
  const web = webRes?.data?.value || {};
  const logo = assetUrl(web.logo);
  return {
    title: web.title || "焦茶記念アーカイブ",
    description: web.subhead || "焦茶さんの作品と記憶を静かにたどる場所",
    icons: logo ? {
      icon: logo,
      shortcut: logo,
      apple: logo,
    } : undefined,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className="site-body min-h-screen antialiased">
        <GlobalExperience />
        <MotionShell>
          <Header />
          <main className="site-main relative z-10">
            {children}
          </main>
          <Footer />
        </MotionShell>
      </body>
    </html>
  );
}
