import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { Explorer } from "@/components/Explorer";
import { displayTitle, type IndexEntry } from "@/lib/data";

const index = (): IndexEntry[] => JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/chorales/index.json"), "utf8"));

export function generateStaticParams() {
  return index().map((e) => ({ id: e.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = index().find((x) => x.id === id);
  if (!e) return {};
  return { title: `${displayTitle(e)} (BWV ${e.bwv})`, description: `Explore the voice leading of Bach’s chorale BWV ${e.bwv} in ${e.key}: solo each part and follow the Roman-numeral analysis.` };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!index().some((x) => x.id === id)) notFound();
  return <Explorer id={id} />;
}
