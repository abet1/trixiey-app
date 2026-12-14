import { Month, Week } from "@/components/calendar";
import { Agenda, DayDetails } from "@/components/plan";
import { TaskSection } from "@/components/tasks";
import { Tabs } from "@/components/ui";

export const metadata = { title: "Calendar · Bloom" };

export default function Calendar() {
  return <>
    <h1>Calendar</h1>
    <div><Tabs label="Calendar view" items={[
      {label:"Month",panel:<Month/>},{label:"Week",panel:<Week/>},{label:"Agenda",panel:<Agenda/>},
    ]}/></div>
    <DayDetails/>
    <TaskSection compact/>
  </>;
}
