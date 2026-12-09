import type { Metadata } from "next";
import { CadenceQuiz } from "@/components/CadenceQuiz";

export const metadata: Metadata = { title: "Cadence trainer", description: "Listen to how each phrase ends: authentic, half, plagal or deceptive." };

export default function Page() {
  return (
    <>
      <header className="mast">
        <p className="kicker">Chorale · practice</p>
        <h1>Cadence trainer</h1>
        <p className="lede">Listen to how each phrase ends: authentic, half, plagal or deceptive.</p>
      </header>
      <CadenceQuiz />
    </>
  );
}
