import type { Metadata, Viewport } from "next";
import { AmbientField } from "./ambient-field";
import "./globals.css";

import { researchSite } from "./paper-metadata";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const overview = {
  title: "Research Overview",
  description: "Explore research on multimodal generation, safety and privacy.",
};
const overviewImage = {
  url: new URL("og-v3.png", researchSite),
  alt: "Eight illustrated projects on multimodal generation, safety and privacy.",
};

export const metadata: Metadata = {
  metadataBase: new URL(researchSite),
  title: {
    default: "Overview",
    template: "%s · Overview",
  },
  description: "A compact overview of research projects.",
  icons: {
    icon: [
      { url: `${basePath}/favicon-32.png?v=3`, type: "image/png", sizes: "32x32" },
      { url: `${basePath}/favicon.svg?v=3`, type: "image/svg+xml", sizes: "any" },
    ],
  },
  openGraph: {
    ...overview,
    type: "website",
    images: [{ ...overviewImage, width: 1200, height: 630, type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    ...overview,
    images: [overviewImage],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

const themeScript = `
  (function () {
    if (location.pathname.split("/").includes("card-art")) return;
    try {
      var storedPreference = localStorage.getItem("research-theme");
      var preference = storedPreference === "light" || storedPreference === "dark"
        ? storedPreference
        : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      localStorage.setItem("research-theme", preference);
      document.documentElement.dataset.themePreference = preference;
      document.documentElement.dataset.theme = preference;
    } catch (_) {}
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AmbientField />
        {children}
      </body>
    </html>
  );
}
