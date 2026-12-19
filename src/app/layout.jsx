import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { NativeShell } from "@/components/app/ui";

export const metadata = {
  title: "PNWC Equipment Lending",
  description: "Hospital equipment lending management system for PNWC.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#143e34",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-canvas text-ink antialiased">
        <AuthProvider>{children}</AuthProvider>
        <NativeShell />
      </body>
    </html>
  );
}
