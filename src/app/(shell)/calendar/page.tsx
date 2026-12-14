import { Month } from "@/components/calendar";
import { TaskSection } from "@/components/tasks";

export const metadata = { title: "Calendar · Bloom" };

export default function Calendar() {
  return <>
    <h1>Calendar</h1>
    <Month/>
    <TaskSection compact/>
  </>;
}
