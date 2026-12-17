import type { Metadata } from "next";
import Link from "next/link";
import { fontVariables } from "@/app/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found | Citizen Services Portal (Academic Prototype)",
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <main className="mx-auto w-full max-w-[1200px] px-4 py-16 md:px-8">
          <h1 className="text-3xl font-bold text-brand-900">Page not found</h1>
          <p className="mt-3 text-ink-muted">The page you are looking for does not exist or has moved.</p>
          <Link href="/en" className="mt-6 inline-block font-semibold text-brand-700 underline">
            Back to home
          </Link>
        </main>
      </body>
    </html>
  );
}
