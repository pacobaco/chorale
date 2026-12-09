import type { Metadata } from "next";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Voice-leading explorer", description: "Pick any of 331 Bach chorales to play part by part with Roman-numeral analysis." };

export default function Page() {
  return (
    <>
      <header className="mast">
        <p className="kicker">Chorale · explorer</p>
        <h1>Voice-leading explorer</h1>
        <p className="lede">Pick a chorale. Solo or mute any voice, loop a phrase, and follow the Roman-numeral analysis under the score.</p>
      </header>
      <Library />
    </>
  );
}
