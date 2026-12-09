import type { Metadata } from "next";
import { ChordQuiz } from "@/components/ChordQuiz";

export const metadata: Metadata = { title: "Chord ID", description: "Hear a chord from a Bach chorale and name it. Answers come from music21’s analysis of the chorale." };

export default function Page() {
  return (
    <>
      <header className="mast">
        <p className="kicker">Chorale · practice</p>
        <h1>Chord ID</h1>
        <p className="lede">Hear a chord from a Bach chorale and name it. Answers come from music21’s analysis of the chorale.</p>
      </header>
      <ChordQuiz />
    </>
  );
}
