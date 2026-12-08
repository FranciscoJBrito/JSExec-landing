import type { Metadata } from "next";
import { IM_Fell_English, UnifrakturMaguntia } from "next/font/google";
import Grimoire from "./Grimoire";

const fell = IM_Fell_English({
  variable: "--font-fell",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const fraktur = UnifrakturMaguntia({
  variable: "--font-fraktur",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WizardJS · Grimoire (prototype)",
  robots: { index: false, follow: false },
};

export default function GrimoirePage() {
  return (
    <div className={`${fell.variable} ${fraktur.variable}`}>
      <Grimoire />
    </div>
  );
}
