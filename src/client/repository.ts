import type { AcademicRepository, Collection, Collections, Entity, RecordBase, Snapshot } from "@/domain/repository";

type Envelope={data:Snapshot;csrf:string;zone:string};
const endpoint="/api/v1/workspace";
async function receive(options?:RequestInit):Promise<Envelope> {
  const res=await fetch(endpoint,{...options,cache:"no-store",credentials:"same-origin"});
  if (res.status===401) window.location.replace("/login");
  if (!res.ok) throw new Error("Workspace unavailable");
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
  get zone(){return this.state.zone;}
  snapshot=()=>this.state.data;
  subscribe=(listener:()=>void)=>{
    this.listeners.add(listener);
    return ()=>{this.listeners.delete(listener);};
  };
  async list<K extends Collection>(key:K) {return this.snapshot()[key] as readonly Entity<K>[];}
  async get<K extends Collection>(key:K,id:string) {return (await this.list(key)).find(r=>r.id===id);}
  private write(key:Collection,id:string,previous:RecordBase|undefined,fields?:Collections[Collection]) {
    const operation=crypto.randomUUID();
    const body=JSON.stringify({key,id,...(fields?{fields:writable(key,fields)}:{archive:true})});
    const action=this.pending.then(async()=>{
      const headers:Record<string,string>={
        "Content-Type":"application/json","Idempotency-Key":operation,"X-Bloom-CSRF":this.state.csrf,
      };
      if (previous) headers["If-Match"]='"'+previous.revision+'"';
      else headers["If-None-Match"]="*";
      const send=()=>receive({method:"POST",headers,body});
      try {this.state=await send();} catch(error) {
        // A transport failure can hide a committed write. Reuse both UUIDs.
        if (!(error instanceof TypeError)) throw error;
        this.state=await send();
      }
      this.listeners.forEach(fn=>fn());
    });
    this.pending=action.catch(()=>{});
    return action;
  }
  async save<K extends Collection>(key:K,fields:Collections[K],previous?:RecordBase) {
    const id=previous?.id??crypto.randomUUID();
    await this.write(key,id,previous,fields);
    const result=await this.get(key,id);
    if (!result) throw new Error("Missing record");
    return result;
  }
  archive<K extends Collection>(key:K,previous:RecordBase) {
    return this.write(key,previous.id,previous);
  }
}
