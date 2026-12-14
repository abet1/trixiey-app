import { personalization } from "@config/personalization";
import { Shell } from "@/components/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { nickname, timezone, appName } = personalization;
  return <Shell nickname={nickname} zone={timezone} name={appName}>{children}</Shell>;
}
