import { Month, Week } from "@/components/calendar";
import { Agenda, DayDetails } from "@/components/plan";
import { TaskSection } from "@/components/tasks";
import { Tabs } from "@/components/ui";
import {QuickAdd} from "@/components/event-editor";

export const metadata = { title: "Calendar · Bloom" };

export default function Calendar() {
  return <>
    <div className="row gap-y-2"><h1>Calendar</h1><QuickAdd/></div>
    <div><Tabs lazy label="Calendar view" items={[
      {label:"Month",panel:<Month/>},{label:"Week",panel:<Week/>},{label:"Agenda",panel:<Agenda/>},
    ]}/></div>
    <DayDetails/>
    <TaskSection compact/>
  </>;
}
