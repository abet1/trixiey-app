import type { AcademicRepository, Collection, Collections, Entity, RecordBase, Snapshot } from "@/domain/repository";
import { civilDay, offset } from "@/domain/days";
import { colors, iso } from "@/domain/planner";

// Synthetic test fixture only. Never imported by the application.
export class PrototypeRepository implements AcademicRepository {
  private data: Snapshot = {
    tasks: [], events: [], subjects: [], schedules: [], exceptions:[], semesters: [], sessions: [], messages: [], settings: [],
  };
  private listeners = new Set<() => void>();
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  snapshot = () => this.data;

  async list<K extends Collection>(key: K) { return this.data[key] as unknown as readonly Entity<K>[]; }
  async get<K extends Collection>(key: K, id: string) { return (await this.list(key)).find(row => row.id === id); }

  private replace<K extends Collection>(key: K, previous: RecordBase | undefined, fields?: Collections[K], id?: string) {
    const rows = this.data[key] as unknown as readonly Entity<K>[];
    if (previous && !rows.some(r => r.id === previous.id && r.revision === previous.revision))
      throw new Error("Outdated record");
    const now = new Date().toISOString();
    const record = fields && { ...fields, id: previous?.id ?? id ?? crypto.randomUUID(),
      createdAt: previous?.createdAt ?? now, updatedAt: now, revision: (previous?.revision ?? 0) + 1 };
    const rest = rows.filter(r => r.id !== previous?.id);
    this.data = {...this.data, [key]: record ? [...rest,record] : rest};
    this.listeners.forEach(listener => listener());
    return record;
  }

  async save<K extends Collection>(key: K, fields: Collections[K], previous?: RecordBase, confirmOverlap?: boolean, intent?: {id:string}) {
    if (previous && key === "sessions") throw new Error("Sessions are immutable");
    return this.replace(key, previous, fields, intent?.id)!;
  }

  async archive<K extends Collection>(key: K, previous: RecordBase) {
    if (key === "settings" || key === "sessions") throw new Error("Protected record");
    const hidden=this.data.subjects.filter(s=>key==="subjects" ? s.id===previous.id :
      key==="semesters" && s.semesterId===previous.id);
    this.replace(key, previous);
    if (key==="semesters" && this.data.settings[0].activeSemesterId===previous.id) {
      const current=this.data.settings[0];
      this.replace("settings",current,{...current,activeSemesterId:null});
    }
    const schedules=this.data.schedules.filter(s=>!hidden.some(c=>c.id===s.subjectId));
    this.data={...this.data,schedules,subjects:this.data.subjects.filter(s=>!hidden.includes(s)),
      pastSubjects:[...this.data.pastSubjects??[],...hidden],
      exceptions:this.data.exceptions.filter(e=>schedules.some(s=>s.id===e.scheduleId))};
  }
}

export async function fictionalWorkspace(now: Date, zone: string, nickname: string) {
  const repo = new PrototypeRepository();
  const today = civilDay(now,zone);
  const date = (n: number) => iso(offset(today,n));
  const term = await repo.save("semesters", {name:"Sample semester", startDate:date(-48), endDate:date(64)});
  await repo.save("settings", {nickname,displayName:"Sample Student",program:"Sample program",greeting:"time",showMascot:true,decorativeMotion:true,welcomeDone:true,sunday:false,activeSemesterId:term.id,focus:25,short:5,long:15,cycleLength:4,
    dailyEnabled:false,deadlineEnabled:true,quietStart:"22:00",quietEnd:"07:00"});
  const ids: string[] = [];
  for (const [i,name] of ["Cognitive Psychology","Developmental Psychology","Psychological Statistics","Research Methods"].entries()) {
    const course = await repo.save("subjects", {name,semesterId:term.id,code:"PSY "+(201+i),room:"Room "+(301+i),
      color:colors[i],notes:"", professor:["Prof. Luna","Dr. Reyes","Prof. Flores","Dr. Cruz"][i]});
    ids.push(course.id);
    await repo.save("schedules",{subjectId:course.id,weekday:new Date(offset(today,[0,1,0,3][i])).getUTCDay() || 7,
      startTime:i<2 ? "09:00":"13:30", endTime:i<2 ? "10:30":"15:00",room:"",classType:"Lecture",notes:""});
  }
  const completedAt = now.toISOString();
  for (const [i,title] of ["Review working memory","Read Chapter 4","Practice z-scores","Outline the interview guide","Make a lifespan timeline"].entries()) {
    await repo.save("tasks",{title,dueDate:date([0,0,0,2,4][i]),dueTime:["17:00",null,"21:00","16:00",null][i],
      priority:i===0?"high":i===1?"low":"normal",subjectId:ids[i===4?1:i],completedAt:i===1?completedAt:null,
      notes:i===0?"Compare the phonological loop and visuospatial sketchpad.":"",
      subtasks:i===0?[{id:crypto.randomUUID(),title:"Read lecture notes",completedAt},
        {id:crypto.randomUUID(),title:"Prepare flashcards",completedAt:null}]:[]});
  }
  await repo.save("events",{title:"Statistics midterm",kind:"exam",allDay:false,color:"lavender",subjectId:ids[2],startDate:date(6),endDate:date(6),
    startTime:"10:00",endTime:"11:30",notes:"Bring a calculator."});
  await repo.save("events",{title:"Study group",kind:"event",allDay:false,color:"sage",subjectId:ids[3],startDate:date(1),endDate:date(1),
    startTime:"15:00",endTime:"16:00",notes:"Library"});
  for (const [i,days] of [4,3,2,1,0].entries()) {
    const end=offset(now.getTime(),-days);
    const endedAt=new Date(end).toISOString();
    await repo.save("sessions",{phase:"focus",subjectId:ids[i%4],endedAt,activeMs:1500000,plannedSeconds:1500,
      taskId:null,cycleIndex:i%4+1,outcome:"completed",segments:[[new Date(end-1500000).toISOString(),endedAt]]});
  }
  for (const body of ["One page at a time. Small steps count, too.","Leave a little room for a stretch between classes.","It’s okay to take the long way through a tricky idea."])
    await repo.save("messages",{kind:"daily",title:"A little reminder",body,showOn:date(0)});
  await repo.save("messages",{kind:"letter",title:"For a busy morning",showOn:date(0),
    body:"Start with one thing you can finish. Take a breath before the next one. There’s no rush to figure everything out today."});
  await repo.save("messages",{kind:"dedication",title:"Made for you",showOn:null,
    body:"A little corner for your ideas, your study breaks, and the things you’re growing into."});
  return repo;
}
