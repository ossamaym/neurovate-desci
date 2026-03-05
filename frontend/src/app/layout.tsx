import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NeuroVate DeSci — Decentralized Science Funding",
  description:
    "Democratizing access to scientific funding for researchers in underserved regions through blockchain technology.",
  keywords: ["DeSci", "science funding", "blockchain", "research", "DAO", "decentralized"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <footer className="border-t border-gray-800 py-8 mt-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500 text-sm">
              <p>&copy; {new Date().getFullYear()} NeuroVate DeSci. All rights reserved.</p>
              <p className="mt-1">Built on Ethereum · Powered by community</p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
