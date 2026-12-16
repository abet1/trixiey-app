import { requirePlanner } from "@/server/auth/session";
import { SettingsBody } from "@/components/preferences";

export default async function Page() {
  await requirePlanner();
  return <><h1>Settings</h1><SettingsBody/></>;
}
