"use client";

import { ErrorState } from "@/components/ui";

export default function ShellError({ reset }: { reset: () => void }) {
  return <ErrorState message="This page couldn’t load." retry={reset}/>;
}
