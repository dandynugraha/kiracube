import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { asset } from "@/lib/assets";
import AppProviders from "@/components/providers/AppProviders";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "KIRA — Solve the Cube, Learn the Code",
  description:
    "Kode Interaktif Rubik's App: scan Rubik Python-mu, solve step-by-step, dan belajar coding interaktif.",
  manifest: asset("/manifest.json"),
  icons: {
    icon: asset("/icons/icon-192.png"),
    apple: asset("/icons/icon-192.png"),
  },
};

export const viewport: Viewport = {
  themeColor: "#800080",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${baloo.variable} ${nunito.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppProviders>
          <div className="mx-auto w-full max-w-md flex-1 flex flex-col relative">
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
