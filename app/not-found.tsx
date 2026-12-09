import Link from "next/link";
export default function NotFound() {
  return (<header className="mast"><h1>Not found</h1><p className="lede">That page isn’t here. <Link href="/">Back to Chorale</Link></p></header>);
}
