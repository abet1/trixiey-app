import { TaskSection } from "@/components/tasks";

export const metadata = { title: "Tasks · Bloom" };

export default async function Tasks({searchParams}:PageProps<"/tasks">) {
  return <TaskSection initialView={(await searchParams).view==="today"?"Today":"All"}/>;
}
