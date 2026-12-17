import type { AcademicRepository, Collection, Collections, Entity, RecordBase, Snapshot, Intent } from "@/domain/repository";

type Envelope={timerOwner:string;data:Snapshot;csrf:string;zone:string};
const endpoint="/api/v1/workspace";
export class SaveError extends Error {
  conflict?:{subjectId:string;date:string;startTime:string;endTime:string};
}
async function receive(options?:RequestInit):Promise<Envelope> {
  const res=await fetch(endpoint,{...options,cache:"no-store",credentials:"same-origin"});
  if (!res.ok) {
    const result=await res.json().catch(()=>null);
    const error=new SaveError(result?.error?.code??"UNAVAILABLE");
    error.conflict=result?.error?.conflict;
    throw error;
  }
  return res.json();
}

function writable(key:Collection,input:Collections[Collection]) {
  const fields:Record<string,unknown>={...input};
  for (const name of ["id","createdAt","updatedAt","revision","archivedAt","validFrom","validTo"]) delete fields[name];
  if (key==="events") delete fields.semesterId;
  if ("subtasks" in input) {
    fields.completed=!!input.completedAt;
    delete fields.completedAt;
    fields.subtasks=input.subtasks.map(s=>({id:s.id,title:s.title,completed:!!s.completedAt}));
  }
  return fields;
}

export class RemoteRepository implements AcademicRepository {
  private state:Envelope;
  private listeners=new Set<()=>void>();
  private pending=Promise.resolve();
  private constructor(initial:Envelope) {this.state=initial;}
  static async open() {return new RemoteRepository(await receive());}
  get timerOwner(){return this.state.timerOwner;}
  refresh() {
    const action=this.pending.then(async()=>{
      const fresh=await receive();
      if (fresh.timerOwner!==this.timerOwner) throw new Error("Changed workspace");
      this.state=fresh;
      this.listeners.forEach(fn=>fn());
    });
    this.pending=action.catch(()=>{});
    return action;
  }
  get zone(){return this.state.zone;}
  snapshot=()=>this.state.data;
  subscribe=(listener:()=>void)=>{
    this.listeners.add(listener);
    return ()=>{this.listeners.delete(listener);};
  };
  async list<K extends Collection>(key:K) {return this.snapshot()[key] as unknown as readonly Entity<K>[];}
  async get<K extends Collection>(key:K,id:string) {return (await this.list(key)).find(r=>r.id===id);}
  private write(key:Collection,id:string,previous:RecordBase|undefined,fields?:Collections[Collection],confirmOverlap?:boolean,intent?:Intent) {
    const operation=intent?.operation??crypto.randomUUID();
    const body=JSON.stringify({key,id,confirmOverlap,...(fields?{fields:writable(key,fields)}:{archive:true})});
    const action=this.pending.then(async()=>{
      if (!navigator.onLine) throw new SaveError("OFFLINE");
      const headers:Record<string,string>={
        "Content-Type":"application/json","Idempotency-Key":operation,"X-Bloom-CSRF":this.state.csrf,
      };
      if (key==="sessions") headers["X-Bloom-Owner"]=this.timerOwner;
      if (previous) headers["If-Match"]='"'+previous.revision+'"';
      else headers["If-None-Match"]="*";
      const send=()=>receive({method:"POST",headers,body});
      try {this.state=await send();} catch(error) {
        // A transport failure can hide a committed write. Reuse both UUIDs.
        // Focus retries are owned by the durable queue, including ambiguous disconnects.
        if (key==="sessions" || !(error instanceof TypeError)) throw error;
        this.state=await send();
      }
      this.listeners.forEach(fn=>fn());
    });
    this.pending=action.catch(()=>{});
    return action;
  }
  async save<K extends Collection>(key:K,fields:Collections[K],previous?:RecordBase,confirmOverlap?:boolean,intent?:Intent) {
    const id=previous?.id??intent?.id??crypto.randomUUID();
    await this.write(key,id,previous,fields,confirmOverlap,intent);
    const result=key==="exceptions" && "scheduleId" in fields
      ? this.snapshot().exceptions.find(e=>e.scheduleId===fields.scheduleId && e.originalDate===fields.originalDate) as Entity<K>|undefined
      : await this.get(key,id);
    if (!result) throw new Error("Missing record");
    return result;
  }
  archive<K extends Collection>(key:K,previous:RecordBase,intent?:Intent) {
    return this.write(key,previous.id,previous,undefined,undefined,intent);
  }
}
