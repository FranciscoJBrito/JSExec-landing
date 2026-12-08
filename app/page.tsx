import { IM_Fell_English, UnifrakturMaguntia } from "next/font/google";
import Grimoire from "./_grimoire/Grimoire";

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

export default function Home() {
  return (
    <div className={`${fell.variable} ${fraktur.variable}`}>
      <Grimoire />
    </div>
  );
}
