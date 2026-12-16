// Domain aggregates. A Sheets adapter will join subtasks and project rows to these shapes.
export type RecordBase = { id: string; revision: number; createdAt: string; updatedAt: string };
export type Priority = "low" | "normal" | "high";
export type Mode = "focus" | "short" | "long";
export type Subtask = { id: string; title: string; completedAt: string | null };
export type Task = {
  title: string; dueDate: string | null; dueTime: string | null; subjectId: string | null;
  priority: Priority; notes: string; completedAt: string | null; subtasks: Subtask[];
};
export type AcademicEvent = {
  kind: "event" | "exam" | "break" | "countdown"; title: string; subjectId: string | null;
  startDate: string; endDate: string; startTime: string | null; endTime: string | null; notes: string;
};
export type Preferences = {
  nickname: string; sunday: boolean; activeSemesterId: string | null;
  focus: number; short: number; long: number; cycleLength: number;
  dailyEnabled: boolean; deadlineEnabled: boolean; quietStart: string; quietEnd: string;
};
export type Collections = {
  tasks: Task;
  events: AcademicEvent;
  subjects: {name: string; semesterId: string; code: string; professor: string; room: string; color: string};
  schedules: {subjectId: string; weekday: number; startTime: string; endTime: string; room: string};
  semesters: {name: string; startDate: string; endDate: string};
  sessions: {phase: Mode; subjectId: string | null; endedAt: string; activeMs: number; segments?: [string,string][]};
  messages: {kind: "daily" | "letter" | "dedication"; title: string; body: string; showOn: string | null};
  settings: Preferences;
};
export type Collection = keyof Collections;
export type Entity<K extends Collection> = Collections[K] & RecordBase;
export type Snapshot = { [K in Collection]: readonly Entity<K>[] };

export interface AcademicRepository {
  list<K extends Collection>(key: K): Promise<readonly Entity<K>[]>;
  get<K extends Collection>(key: K, id: string): Promise<Entity<K> | undefined>;
  save<K extends Collection>(key: K, fields: Collections[K], previous?: RecordBase): Promise<Entity<K>>;
  archive<K extends Collection>(key: K, previous: RecordBase): Promise<void>;
}
