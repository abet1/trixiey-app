"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, CircleCheckBig, Flower2, House, Settings, Timer } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { fictionalWorkspace, type PrototypeRepository } from "@/client/prototype";
import { WorkspaceProvider } from "@/client/workspace";
import { SettingsBody, NotificationsBody } from "./preferences";
import { BottomSheet, ErrorState, IconButton, Skeleton, Toast } from "./ui";

const links = [
  ["/", "Home", House], ["/calendar", "Calendar", CalendarDays], ["/tasks", "Tasks", CircleCheckBig],
  ["/focus", "Focus", Timer], ["/garden", "Garden", Flower2],
] as const;

export function Shell({ name, nickname, zone, children }: {
  name: string; nickname: string; zone: string; children: ReactNode;
}) {
  const path = usePathname();
  const [panel, setPanel] = useState<"Settings" | "Notifications" | null>(null);
  const [repo,setRepo] = useState<PrototypeRepository>();
  const [failed,setFailed] = useState(false);
  const [attempt,retry] = useState(0);
  const [message, notify] = useState("");
  const dismiss = useCallback(() => notify(""), []);

  useEffect(() => {
    let alive = true;
    fictionalWorkspace(new Date(),zone,nickname).then(value => {
      if (alive) setRepo(value);
    }).catch(() => {if (alive) setFailed(true);});
    return () => {alive = false;};
  }, [zone,nickname,attempt]);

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
      <span className="preview-label">Fictional data</span>
      <div className="ml-auto flex gap-1">
        <IconButton label="Notifications" disabled={!repo} aria-haspopup="dialog" onClick={() => setPanel("Notifications")}><Bell/></IconButton>
        <IconButton label="Settings" disabled={!repo} aria-haspopup="dialog" onClick={() => setPanel("Settings")}><Settings/></IconButton>
      </div>
    </header>
    {repo ? <WorkspaceProvider repo={repo} zone={zone} notify={notify}>
      <main id="content" tabIndex={-1}>{children}</main>
      {panel && <BottomSheet title={panel} onClose={() => setPanel(null)}>
        {panel === "Settings" ? <SettingsBody close={() => setPanel(null)}/> : <NotificationsBody/>}
      </BottomSheet>}
    </WorkspaceProvider> : failed ?
      <ErrorState message="Couldn’t load fictional records." retry={() => {setFailed(false);retry(v=>v+1);}}/> : <Skeleton/>}
    <nav aria-label="Main" className="dock">
      {links.map(([href, label, Icon]) =>
        <Link href={href} key={href} aria-current={path === href ? "page" : undefined}>
          <span><Icon size={23} aria-hidden/></span>{label}
        </Link>)}
    </nav>
    <Toast message={message} dismiss={dismiss}/>
  </div>;
}
