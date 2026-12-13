import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pesalam (பேசலாம்) — Tamil-first English Speaking Partner",
  description:
    "A calm, patient speaking partner that takes Tamil speakers from scratch to fluent English through adaptive placement, bite-sized lessons, and AI voice role-play.",
};

export const viewport: Viewport = {
  themeColor: "#F9F6F0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ta"
      className={`${inter.variable} ${notoSansTamil.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground mixed-script antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
