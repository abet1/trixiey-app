"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, CircleCheckBig, Flower2, House, Settings, Timer } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { civilDay } from "@/domain/days";
import { FloralCorner } from "./flowers";
import { BottomSheet, EmptyState, IconButton, Select, Skeleton, Toast } from "./ui";

type Task = { id: string; title: string; notes: string; day: number; done: boolean };
type Workspace = {
  today: number;
  day: number;
  select: (day: number) => void;
  sunday: boolean;
  tasks: Task[];
  setTasks: Dispatch<SetStateAction<Task[]>>;
  notify: (message: string) => void;
  nickname: string;
};

const WorkspaceContext = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Missing shell layout");
  return value;
}

const links = [
  ["/", "Home", House], ["/calendar", "Calendar", CalendarDays], ["/tasks", "Tasks", CircleCheckBig],
  ["/focus", "Focus", Timer], ["/garden", "Garden", Flower2],
] as const;

export function Shell({ name, nickname, zone, children }: {
  name: string; nickname: string; zone: string; children: ReactNode;
}) {
  const path = usePathname();
  const [panel, setPanel] = useState<"Settings" | "Notifications" | null>(null);
  const [today, setToday] = useState<number>();
  const [selected, select] = useState<number>();
  const [sunday, setSunday] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [message, notify] = useState("");
  const dismiss = useCallback(() => notify(""), []);

  useEffect(() => {
    const refresh = () => setToday(civilDay(new Date(), zone));
    refresh();
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [zone]);

  return <div className="shell" onClickCapture={event => {
    // WebKit may leave focus on the previous control after a pointer click.
    if (event.target instanceof Element) {
      event.target.closest<HTMLElement>('button[aria-haspopup="dialog"]')?.focus({ preventScroll: true });
    }
  }}>
    <a className="skip" href="#content">Skip to content</a>
    <header className="flex items-center gap-1">
      <Link href="/" className="brand">
        <svg viewBox="-30 -30 60 60" aria-hidden="true" className="size-9">
          <g fill="#ffcf43">
            {Array.from({length: 8}, (_, i) =>
              <ellipse key={i} transform={`rotate(${45*i})`} cy="-16" rx="7" ry="13"/>)}
          </g>
          <circle r="10" fill="#72472b"/>
        </svg>
        {name}
      </Link>
      <div className="ml-auto flex gap-1">
        <IconButton label="Notifications" aria-haspopup="dialog" onClick={() => setPanel("Notifications")}><Bell/></IconButton>
        <IconButton label="Settings" aria-haspopup="dialog" onClick={() => setPanel("Settings")}><Settings/></IconButton>
      </div>
    </header>
    <main id="content" tabIndex={-1}>
      {today === undefined ? <Skeleton/> : (
        <WorkspaceContext.Provider value={{ today, day: selected ?? today, select, sunday, tasks, setTasks, notify, nickname }}>
          {children}
        </WorkspaceContext.Provider>
      )}
    </main>
    <nav aria-label="Main" className="dock">
      {links.map(([href, label, Icon]) =>
        <Link href={href} key={href} aria-current={path === href ? "page" : undefined}>
          <span><Icon size={23} aria-hidden/></span>{label}
        </Link>)}
    </nav>
    {panel && <BottomSheet title={panel} onClose={() => setPanel(null)}>
      {panel === "Settings" ? <div className="grid gap-5">
        <p>Hi, {nickname}! Your dates follow {zone}.</p>
        <Select label="Start the week on" value={sunday ? "Sunday" : "Monday"}
          onChange={e => setSunday(e.target.value === "Sunday")}>
          <option>Monday</option><option>Sunday</option>
        </Select>
        <p className="text-meta text-muted">Settings and tasks stay in this tab until you reload.</p>
      </div> : <EmptyState art={<FloralCorner className="w-20"/>} title="All caught up">No notifications right now.</EmptyState>}
    </BottomSheet>}
    <Toast message={message} dismiss={dismiss}/>
  </div>;
}
