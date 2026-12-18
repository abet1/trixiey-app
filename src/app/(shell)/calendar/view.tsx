"use client";

import {useState} from "react";
import {Academics} from "@/components/academics";
import {Month,Week} from "@/components/calendar";
import {QuickAdd} from "@/components/event-editor";
import {Agenda,DayDetails} from "@/components/plan";
import {TaskSection} from "@/components/tasks";
import {Tabs} from "@/components/ui";

export default function Calendar() {
  const [view,setView]=useState(0);
  const items=[
    {label:"Month",panel:<Month/>},
    {label:"Week",panel:<Week/>},
    {label:"Agenda",panel:<Agenda/>},
    {label:"Classes",panel:<div className="stack"><Academics kind="schedules" embedded/></div>},
  ];
  const classes=items[view].label==="Classes";
  return <>
    <div className="row gap-y-2"><h1>Calendar</h1>{!classes && <QuickAdd/>}</div>
    <div className="calendar-views">
      <Tabs lazy label="Calendar view" items={items} selectedIndex={view} onSelect={setView}/>
    </div>
    {!classes && <><DayDetails/><TaskSection compact/></>}
  </>;
}
