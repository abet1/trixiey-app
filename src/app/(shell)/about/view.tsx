"use client";

import Link from "next/link";
import {useWorkspace} from "@/client/workspace";
import {Daisies} from "@/components/daisies";

export default function About() {
  const {settings}=useWorkspace();
  return <>
    <h1>About Bloom</h1>
    <div className="grid justify-items-center gap-2 text-center">
      <Daisies/>
      <p>A little space to grow.</p>
      <h2 className="section-title">For {settings.displayName}</h2>
      {settings.program && <p>{settings.program}</p>}
      <Link className="button quiet mt-3" href="/letters#made-for-you">Made for You</Link>
    </div>
    <p className="meta">Anyone with the Bloom URL can read and edit this planner and read released letters.</p>
  </>;
}
