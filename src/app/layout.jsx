import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

export const metadata = {
  title: "PNWC Equipment Lending",
  description: "Hospital equipment lending management system for PNWC.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-[#f3f5f0] font-[Segoe_UI_Variable,Aptos,Segoe_UI,sans-serif] text-[#1a2825]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
