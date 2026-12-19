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
  themeColor: "#3b2468",
};

// Runs before the page paints. In the Android app, on the first load of a
// launch, it hides the page until AnimatedSplash is on screen, so the native
// splash can be short without the login page flashing first. Safety net:
// the page shows again after 6 s even if the app script never runs.
const splashGuard = `try{var c=window.Capacitor;if(c&&c.isNativePlatform&&c.isNativePlatform()&&!sessionStorage.getItem("pnwc-splash-seen")){var r=document.documentElement;r.classList.add("splash-pending");setTimeout(function(){r.classList.remove("splash-pending")},6000)}}catch(e){}`;

export default function RootLayout({ children }) {
  // suppressHydrationWarning: the Capacitor shell sets safe-area CSS
  // variables on <html>, and splashGuard may add a class, before hydration.
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: splashGuard }} />
      </head>
      <body className="min-h-full bg-canvas text-ink antialiased">
        <AuthProvider>{children}</AuthProvider>
        <NativeShell />
      </body>
    </html>
  );
}
