import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Familjen_Grotesk } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const display = Big_Shoulders({
  variable: "--font-shoulders",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const body = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AI1 Travel Planner — All-in-one planner for Malaysia",
  description:
    "Plan a Malaysia trip that fits your budget: constraint-optimised itineraries, hidden gems, explainable recommendations and pre-trip safety briefings.",
};

export const viewport: Viewport = {
  themeColor: "#00105b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`}>
      <body className="min-h-full">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
