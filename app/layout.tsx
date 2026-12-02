import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StoreProvider from "./StoreProvider";
import { Toaster } from "react-hot-toast";
import { GoogleAnalytics } from '@next/third-parties/google'

export const metadata: Metadata = {
  title: "CareerOnDoor - Your Gateway to Career Success",
  description:
    "CareerOnDoor connects job seekers with top companies. Explore job opportunities, career advice, and hiring trends. Start your journey today!",
    keywords:
    "jobs, career, hiring, job search, career opportunities, recruitment, employment, CareerOnDoor",
  authors: [{ name: "CareerOnDoor Team", url: "https://careerondoor.tech" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>

      <meta name="google-site-verification" content="KEEzMzycN6LOuzLZTQ6dPnuOKG5_xzDBWlB8DMmQhsU" />
      {process.env.NODE_ENV === "production" && (
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9075132581085185"
          crossOrigin="anonymous"
        />
      )}
      </head>
      <body>
                
        <StoreProvider> 
        <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#FFFFFF",
            color: "#334155",
            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
            borderRadius: "0.75rem",
            padding: "1rem",
            fontSize: "0.875rem",
            fontWeight: "500",
          },
          success: {
            iconTheme: {
              primary: "#10B981",
              secondary: "#FFFFFF",
            },
          },
        }}
      />
          <Navbar />
          <main>
            <Suspense fallback={<p role="status" className="mx-auto max-w-xl px-4 py-16 text-center text-slate-600">Loading page…</p>}>
              {children}
            </Suspense>
          </main>
          <Footer />
        </StoreProvider>
        {process.env.NODE_ENV === "production" && <GoogleAnalytics gaId="G-CLNL55WT89" />}
      </body>
    </html>
  );
}
