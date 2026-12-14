import { personalization } from "@config/personalization";
import { Daisies } from "@/components/daisies";
import Link from "next/link";

export default function Welcome() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
      <Daisies />
      <h1 className="mt-4 font-display text-7xl font-semibold tracking-tight sm:text-8xl">
        {personalization.appName}
      </h1>
      <p className="mt-4 text-lg font-medium tracking-wide sm:text-xl">
        {personalization.tagline}
      </p>
      <Link href="/" className="button primary mt-6">Open Bloom</Link>
    </main>
  );
}
