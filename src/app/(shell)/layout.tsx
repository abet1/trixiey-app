import { personalization } from "@config/personalization";
import { Shell } from "@/components/shell";

export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { timezone, appName } = personalization;
  return <Shell zone={timezone} name={appName}>{children}</Shell>;
}
