import { requirePlanner } from "@/server/auth/session";
import View from "./view";

export default async function Page() {
  await requirePlanner();
  return <View/>;
}
