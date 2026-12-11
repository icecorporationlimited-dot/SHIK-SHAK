
import type { Metadata, Viewport } from "next";
import "./globals.css";

import Providers from "@/components/Providers";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: {
    default: "SHIK-SHAK | Find Your Perfect Teacher",
    template: "%s | SHIK-SHAK",
  },
  description:
    "Discover, compare and review JEE and NEET teachers. Find the right teacher through real student experiences.",
  applicationName: "SHIK-SHAK",
  keywords: [
    "SHIK-SHAK",
    "JEE teachers",
    "NEET teachers",
    "Teacher reviews",
    "Teacher ratings",
    "ALLEN",
    "PW",
    "Aakash",
    "Physics",
    "Chemistry",
    "Biology",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#142238",
};

const themeScript = `
(function () {
  try {
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      document.documentElement.dataset.theme = savedTheme;
    }
  } catch (error) {}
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
        <Providers>
          <Header />
          <main className="shell">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
