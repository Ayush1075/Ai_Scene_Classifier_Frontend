import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VisionSafe",
  description: "AI navigation assistant for street scene analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
