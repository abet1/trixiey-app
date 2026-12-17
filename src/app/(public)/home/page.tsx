import { redirect } from "next/navigation";

// Redirect before the planner layout starts loading the workspace.
export default function HomeAlias() {
  redirect("/");
}
