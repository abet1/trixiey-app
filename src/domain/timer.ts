import type {Mode,Preferences,StudySession} from "./repository";

export type Result=StudySession & {id:string};
export type Timer={
  revision:number;
  status:"idle"|"running"|"paused"|"completed";
  mode:Mode;
  subjectId:string|null;
  taskId:string|null;
  muted:boolean;
  completed:number;
  last:number;
  run:null|{
    id:string;
    plan:number;
    cycle:number;
    index:number;
    start:number|null;
    segments:[number,number][];
  };
};
export type TimerBook={timer:Timer;pending:Result[];conflicts:string[]};
export type Action=
  |{type:"start";id:string}
  |{type:"pause"|"resume"|"check"|"mute"|"skip"}
  |{type:"reset";mode:Mode}
  |{type:"select";subjectId:string|null;taskId:string|null};
export type Plan=Pick<Preferences,Mode|"cycleLength">;

export function initialBook(completed=0):TimerBook {
  return {timer:{revision:0,status:"idle",mode:"focus",subjectId:null,taskId:null,
    muted:false,completed,last:0,run:null},pending:[],conflicts:[]};
}
export function elapsed(timer:Timer,now:number) {
  const run=timer.run;
  if (!run) return 0;
  const closed=run.segments.reduce((sum,[a,b])=>sum+b-a,0);
  return Math.min(run.plan,closed+(run.start===null?0:Math.max(0,now-run.start)));
}
export function target(timer:Timer) {
  const run=timer.run;
  return run && run.start!==null ? run.start+run.plan-elapsed(timer,run.start):null;
}
export function validPlan(p:Plan) {
  return [p.focus,p.short,p.long,p.cycleLength].every(n=>Number.isInteger(n)&&n>=1&&n<=180)
    && p.cycleLength<=12;
}

const iso=(at:number)=>new Date(at).toISOString();

// One dispatch produces at most one terminal record. A completed timer displays
// the suggested next phase, waiting for a distinct Start action.
export function transition(book:TimerBook,action:Action,now:number,p:Plan):TimerBook {
  const t=book.timer;
  const run=t.run;
  if (run && now<t.last) throw new Error("CLOCK");
  const deadline=target(t);
  const finished=deadline!==null && deadline<=now;
  function update(fields:Partial<Timer>):TimerBook {
    return {...book,timer:{...t,...fields,last:now,revision:t.revision+1}};
  }
  if (finished || action.type==="reset" || (action.type==="skip" && t.mode!=="focus")) {
    const focus=t.mode==="focus";
    const mode=finished ? (focus ? (run!.index===run!.cycle?"long":"short"):"focus")
      :action.type==="reset"?action.mode:"focus";
    const next=update({status:finished?"completed":"idle",mode,run:null,
      completed:t.completed+Number(finished && focus)});
    if (!run || (!finished && !focus)) return next;
    const end=finished?deadline:now;
    const activeMs=elapsed(t,end);
    if (activeMs===0) return next;
    const segments=run.segments.slice();
    if (run.start!==null && end>run.start) segments.push([run.start,end]);
    const result:Result={
      id:run.id,phase:t.mode,subjectId:focus?t.subjectId:null,taskId:focus?t.taskId:null,
      cycleIndex:run.index,plannedSeconds:run.plan/1000,activeMs,endedAt:iso(end),
      segments:segments.map(([a,b])=>[iso(a),iso(b)]),outcome:finished?"completed":"abandoned",
    };
    return {...next,pending:[...book.pending,result]};
  }
  switch(action.type) {
    case "mute":return update({muted:!t.muted});
    case "select":return run?book:update({taskId:action.taskId,subjectId:action.subjectId});
    case "start":
      if (run) return book;
      if (!validPlan(p)) throw new Error("PLAN");
      return update({status:"running",run:{id:action.id,start:now,segments:[],plan:p[t.mode]*60000,
        cycle:p.cycleLength,index:t.completed%p.cycleLength+1}});
    case "pause":{
      if (!run || run.start===null) return book;
      const segments=run.segments.slice();
      if (now>run.start) segments.push([run.start,now]);
      return update({status:"paused",run:{...run,start:null,segments}});
    }
    case "resume":
      if (!run || run.start!==null) return book;
      if (run.segments.length>=800) throw new Error("LIMIT");
      return update({status:"running",run:{...run,start:now}});
    default:return book;
  }
}

export function matches(result:Result,stored:StudySession & {id:string}) {
  return result.id===stored.id && result.activeMs===stored.activeMs &&
    result.plannedSeconds===stored.plannedSeconds && result.cycleIndex===stored.cycleIndex &&
    result.outcome===stored.outcome && result.phase===stored.phase && result.endedAt===stored.endedAt &&
    result.subjectId===stored.subjectId && result.taskId===stored.taskId &&
    JSON.stringify(result.segments)===JSON.stringify(stored.segments);
}
export function settle(book:TimerBook,item:Result,confirmed:boolean):TimerBook {
  if (!book.pending.some(s=>s.id===item.id)) return book;
  if (!confirmed) return {...book,conflicts:[...new Set([...book.conflicts,item.id])]};
  return {...book,pending:book.pending.filter(s=>s.id!==item.id),conflicts:book.conflicts.filter(id=>id!==item.id)};
}
export const retryDelay=(failures:number)=>Math.min(300000,5000*2**Math.min(failures,6));
