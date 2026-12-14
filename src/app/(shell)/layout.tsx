import { personalization } from "@config/personalization";
import { Shell } from "@/components/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  // This build is a dedicated prototype. Never substitute a mock for a live data failure.
  if (process.env.BLOOM_DATA_MODE && process.env.BLOOM_DATA_MODE !== "prototype") {
    throw new Error("Only the fictional prototype is available in this build.");
  }
  const { nickname, timezone, appName } = personalization;
  return <Shell nickname={nickname} zone={timezone} name={appName}>{children}</Shell>;
}
