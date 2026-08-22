import type { Metadata } from "next";
import { Fira_Sans, Fira_Code } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";
import Script from "next/script"

const firaSans = Fira_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const firaCode = Fira_Code({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vetxo.com"),
  title: {
    default: "Vetxo - Sistema de Gestión Veterinaria",
    template: "%s | Vetxo",
  },
  description:
    "Sistema de gestión integral para clínicas veterinarias. Administra citas, historiales clínicos, medicamentos, recetas y más. SaaS multi-clínica.",
  keywords: [
    "veterinaria", "gestión veterinaria", "clínica veterinaria", "software veterinario",
    "citas veterinarias", "historial clínico", "SaaS veterinario", "Vetxo",
  ],
  manifest: "/manifest.json",
  icons: {
    apple: "/icons/icon-192.svg",
  },
  appleWebApp: {
    capable: true,
    title: "Vetxo",
    statusBarStyle: "black-translucent",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  openGraph: {
    type: "website",
    locale: "es_PE",
    siteName: "Vetxo",
    title: "Vetxo - Sistema de Gestión Veterinaria",
    description:
      "Sistema de gestión integral para clínicas veterinarias. Administra citas, historiales clínicos, medicamentos, recetas y más.",
    url: "https://vetxo.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vetxo - Sistema de Gestión Veterinaria",
    description:
      "Sistema de gestión integral para clínicas veterinarias. Administra citas, historiales clínicos, medicamentos, recetas y más.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${firaSans.variable} ${firaCode.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans" suppressHydrationWarning>
        <Providers>
          {children}
          <Toaster />
          <Script id="sw-register" strategy="afterInteractive">
            {`if("serviceWorker"in navigator){navigator.serviceWorker.register("/sw.js")}`}
          </Script>
        </Providers>
      </body>
    </html>
  );
}
