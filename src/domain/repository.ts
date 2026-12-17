// Domain aggregates. A Sheets adapter will join subtasks and project rows to these shapes.
export type RecordBase = { id: string; revision: number; createdAt: string; updatedAt: string };
export type Priority = "low" | "normal" | "high" | "urgent";
export type Mode = "focus" | "short" | "long";
export type Subtask = { id: string; title: string; completedAt: string | null };
export type Task = {
  title: string; dueDate: string | null; dueTime: string | null; subjectId: string | null;
  priority: Priority; notes: string; completedAt: string | null; subtasks: Subtask[];
};
export type AcademicEvent = {
  allDay:boolean; color:string;
  kind: "event" | "exam" | "break" | "countdown"; title: string; subjectId: string | null;
  startDate: string; endDate: string; startTime: string | null; endTime: string | null; notes: string;
};
export type Preferences = {
  displayName:string; program:string; greeting:"time"|"hello"|"welcome";
  showMascot:boolean; decorativeMotion:boolean; welcomeDone:boolean;
  nickname: string; sunday: boolean; activeSemesterId: string | null;
  focus: number; short: number; long: number; cycleLength: number;
  dailyEnabled: boolean; deadlineEnabled: boolean; quietStart: string; quietEnd: string;
};
export type StudySession = {
  phase:Mode; subjectId:string|null; taskId:string|null; plannedSeconds:number; cycleIndex:number;
  endedAt:string; activeMs:number; segments:[string,string][]; outcome:"completed"|"abandoned";
};
export type Collections = {
  tasks: Task;
  events: AcademicEvent;
  subjects: {name: string; semesterId: string; code: string; professor: string; room: string; color: string; notes:string};
  schedules: {subjectId: string; weekday: number; startTime: string; endTime: string; room: string;
    classType:string; notes:string; validFrom?:string|null; validTo?:string|null};
  exceptions: {scheduleId:string; originalDate:string; action:"move"|"cancel"|"restore";
    newDate:string|null; startTime:string|null; endTime:string|null; room:string|null};
  semesters: {name: string; startDate: string; endDate: string};
  sessions: StudySession;
  messages: {kind: "daily" | "letter" | "dedication"; title: string; body: string; showOn: string | null};
  settings: Preferences;
};
export type Collection = keyof Collections;
export type Intent={id:string;operation:string};
export type Entity<K extends Collection> = Collections[K] & RecordBase;
export type Snapshot = { [K in Collection]: readonly Entity<K>[] } & {
  pastSubjects?:readonly Pick<Entity<"subjects">,"name"|"id"|"color">[];
};

export interface AcademicRepository {
  list<K extends Collection>(key: K): Promise<readonly Entity<K>[]>;
  get<K extends Collection>(key: K, id: string): Promise<Entity<K> | undefined>;
  save<K extends Collection>(key: K, fields: Collections[K], previous?: RecordBase, confirmOverlap?:boolean, intent?:Intent): Promise<Entity<K>>;
  archive<K extends Collection>(key: K, previous: RecordBase, intent?:Intent): Promise<void>;
}
