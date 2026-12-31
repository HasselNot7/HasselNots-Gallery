import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import PageBackground from "@/components/PageBackground";
import VisitTracker from "@/components/VisitTracker";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import CommandPalette from "@/components/CommandPalette";
import NewYearSplash from "@/components/NewYearSplash";
import { DEFAULT_SETTINGS, fetchSettings, isOn } from "@/lib/api-server";
import { SiteConfigProvider } from "@/lib/site-config";

const sigmaSerif = localFont({
  src: "./fonts/SigmaSerif-Text.ttf",
  weight: "100 900",
  variable: "--font-sigma",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSettings();
  const siteTitle = settings?.site_title?.trim() || DEFAULT_SETTINGS.site_title;
  return {
    title: {
      default: siteTitle,
      template: `%s — ${siteTitle}`,
    },
    description: settings?.site_tagline?.trim() || DEFAULT_SETTINGS.site_tagline,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await fetchSettings();
  const ripple = {
    ink1: settings?.water_ink1 || "#171717",
    ink2: settings?.water_ink2 || "#0a0a0a",
    inkTop: parseFloat(settings?.water_ink_top || "0.15"),
    strength: parseFloat(settings?.water_strength || "1.0"),
  };

  const defaultTheme =
    settings?.site_theme_mode === "dark" || settings?.site_theme_mode === "system"
      ? settings.site_theme_mode
      : "light";
  const allowThemeOverride = settings?.show_theme_toggle !== "false";

  return (
    <html
      lang="en"
      className={`h-full antialiased ${sigmaSerif.variable}`}
      data-default-theme={defaultTheme}
      data-allow-theme-override={allowThemeOverride ? "true" : "false"}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var r=document.documentElement;var def=r.getAttribute('data-default-theme')||'light';var allow=r.getAttribute('data-allow-theme-override')!=='false';var saved=allow?localStorage.getItem('gallery_theme'):null;var mode=(saved==='dark'||saved==='light')?saved:(def==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):def);if(mode==='dark'){r.classList.add('dark');r.setAttribute('data-theme','dark');r.style.colorScheme='dark';}else{r.classList.remove('dark');r.setAttribute('data-theme','light');r.style.colorScheme='light';}}catch(e){}})();`,
          }}
        />
        <link rel="preconnect" href="https://cdn.hasselnot.site" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.hasselnot.site" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Noto+Serif+SC:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col relative">
        <PageBackground ripple={ripple} enabled={isOn(settings?.show_water_ripple)} />
        <VisitTracker />
        <SiteConfigProvider value={settings}>
          <NewYearSplash
            enabled={isOn(settings?.show_new_year_splash)}
            brandName={settings?.site_title?.trim() || DEFAULT_SETTINGS.site_title}
          />
          <div className="relative z-10 flex flex-col flex-1">{children}</div>
          <CommandPalette />
          <ScrollToTopButton />
        </SiteConfigProvider>
      </body>
    </html>
  );
}
