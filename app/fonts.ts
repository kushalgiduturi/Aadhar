import { Noto_Sans, Noto_Sans_Devanagari, Noto_Sans_Telugu } from "next/font/google";

export const notoLatin = Noto_Sans({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});

export const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-deva",
  display: "swap",
});

export const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  variable: "--font-telu",
  display: "swap",
});

export const fontVariables = [notoLatin.variable, notoDevanagari.variable, notoTelugu.variable].join(" ");
