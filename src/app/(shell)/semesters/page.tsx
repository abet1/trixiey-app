import { requirePlanner } from "@/server/auth/session";
import { Academics } from "@/components/academics";

export default async function Page() {
  await requirePlanner();
  return <Academics kind="semesters"/>;
}
