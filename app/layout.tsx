import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "YouKnow", description: "test" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="font-body text-ink min-h-screen">{children}</body>
    </html>
  );
}
