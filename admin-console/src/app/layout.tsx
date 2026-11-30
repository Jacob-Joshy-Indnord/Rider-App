import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dispatcher console",
  description: "Indnord shuttle dispatcher admin console",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
