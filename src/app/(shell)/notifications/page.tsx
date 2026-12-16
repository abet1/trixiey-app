import { requirePlanner } from "@/server/auth/session";
import { NotificationsBody } from "@/components/preferences";

export default async function Page() {
  await requirePlanner();
  return <><h1>Notifications</h1><NotificationsBody/></>;
}
