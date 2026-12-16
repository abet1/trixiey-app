import { requirePlanner } from "@/server/auth/session";
import { TaskSection } from "@/components/tasks";

export const metadata = { title: "Tasks · Bloom" };

export default async function Tasks() {
  await requirePlanner();
  return <TaskSection/>;
}
