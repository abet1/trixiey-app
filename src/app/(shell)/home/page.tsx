import { requirePlanner } from "@/server/auth/session";
import { redirect } from "next/navigation";

export default async function HomeAlias() {
  await requirePlanner();
  redirect("/");
}
