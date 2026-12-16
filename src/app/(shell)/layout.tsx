import { requirePlanner } from "@/server/auth/session";
import { personalization } from "@config/personalization";
import { Shell } from "@/components/shell";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requirePlanner();
  const { timezone, appName } = personalization;
  return <Shell zone={timezone} name={appName}>{children}</Shell>;
}
