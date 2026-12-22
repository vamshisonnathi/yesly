import type { Metadata } from "next";
import { headers } from "next/headers";
import { Dancing_Script, Fraunces, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Guest card only: a display serif for titles and a script for the "invites you" line.
const display = Fraunces({ variable: "--font-display", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const script = Dancing_Script({ variable: "--font-script", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  // Absolute URLs for og:image, whatever domain the app was deployed to.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return {
    metadataBase: new URL(`${proto}://${host}`),
    title: { default: process.env.SITE_NAME || "Yesly", template: "%s" },
    description: "Event invitations with yes / no RSVP.",
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${script.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
