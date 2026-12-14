import Link from "next/link";
import { Play } from "lucide-react";
import { personalization } from "@config/personalization";
import { Meadow } from "@/components/meadow";
import { Week } from "@/components/calendar";
import { TaskSection } from "@/components/tasks";

export default function Home() {
  return <>
    <header className="welcome">
      <Meadow/>
      <div className="relative">
        <h1>Hello, {personalization.nickname}!
          <svg viewBox="0 0 40 40" aria-hidden="true" className="ml-2 inline-block w-[.79em] align-baseline">
            <path d="M15 35C-7 10 6 -5 18 14C37 -7 50 18 15 35Z" fill="#f5aaa0" stroke="#bf6958" strokeWidth="2.4" strokeLinejoin="round"/>
          </svg>
        </h1>
        <p>{personalization.tagline}</p>
        <Link href="/focus" className="button primary">
          <Play size={16} fill="currentColor" aria-hidden/>Start focus
        </Link>
      </div>
    </header>
    <Week/>
    <TaskSection compact/>
  </>;
}
