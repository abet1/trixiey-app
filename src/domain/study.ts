import type {Entity,StudySession} from "./repository";

export function qualifies(session:StudySession) {
  return session.phase==="focus" && session.outcome==="completed" &&
    session.plannedSeconds>0 && session.activeMs===session.plannedSeconds*1000 &&
    session.activeMs===session.segments.reduce((sum,[a,b])=>sum+(Date.parse(b)-Date.parse(a)),0);
}

export function speciesAt(ordinal:number) {
  if (ordinal>=10) return "Sunflower";
  if (ordinal>=5) return "Tulip";
  return "Daisy";
}

export type Bloom={id:string;species:ReturnType<typeof speciesAt>};
export const plotSize=10;

export function flowersFor(sessions:readonly Entity<"sessions">[]):Bloom[] {
  const unique=new Map(sessions.map(s=>[s.id,s]));
  return [...unique.values()].filter(qualifies)
    .sort((a,b)=>a.endedAt.localeCompare(b.endedAt)||a.id.localeCompare(b.id))
    .map(({id},i)=>({id,species:speciesAt(i+1)}));
}
