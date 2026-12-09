import type { Metadata } from "next";
import { BassTrainer } from "@/components/BassTrainer";

export const metadata: Metadata = { title: "Bass-line dictation", description: "Hear the soprano, then tap or sing the bass Bach wrote under it." };

export default function Page() {
  return (
    <>
      <header className="mast">
        <p className="kicker">Chorale · practice</p>
        <h1>Bass-line dictation</h1>
        <p className="lede">Hear the soprano, then tap or sing the bass Bach wrote under it.</p>
      </header>
      <BassTrainer />
    </>
  );
}
