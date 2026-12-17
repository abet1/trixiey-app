import {initialBook,matches,retryDelay,settle,target,transition,type Action,type TimerBook} from "@/domain/timer";
import {RemoteRepository,SaveError} from "./repository";
import {changeBook} from "./timer-storage";
import {Chime} from "./chime";

type State={book:TimerBook;ready:boolean;busy:boolean;problem:string;sync:string};
const storageWarning="Timer storage is unavailable. Allow site storage and reload before starting.";
const clockWarning="The device clock moved back. Check the time and retry to continue safely.";

export class FocusController {
  private state:State={book:initialBook(),ready:false,busy:false,problem:"",sync:""};
  private listeners=new Set<()=>void>();
  private repo:RemoteRepository;
  private channel?:BroadcastChannel;
  private sound=new Chime();
  private alive=false;
  private sending=false;
  private retry?:number;
  private failures=0;
  private seen=0;
  private checking=false;
  private notify:(message:string)=>void;

  constructor(repo:RemoteRepository,notify:(message:string)=>void) {
    this.repo=repo;
    this.notify=notify;
  }
  subscribe=(listener:()=>void)=>{
    this.listeners.add(listener);
    return ()=>{this.listeners.delete(listener);};
  };
  snapshot=()=>this.state;
  private publish(next:Partial<State>) {
    if (!this.alive) return;
    this.state={...this.state,...next};
    this.listeners.forEach(listener=>listener());
  }
  private get owner(){return this.repo.timerOwner;}
  private apply=async(action:Action,revision?:number)=>{
    if (!this.alive) return;
    if (!this.owner || !navigator.locks || !this.channel) return this.publish({problem:storageWarning});
    const now=Date.now();
    let changed=false;
    let completed=false;
    try {
      const book=await changeBook(this.owner,stored=>{
        if (!this.alive || (!stored && this.state.ready)) throw new Error("CLOSED");
        const data=this.repo.snapshot();
        const prior=stored??initialBook(data.sessions.filter(s=>s.phase==="focus" && s.outcome==="completed").length);
        if (revision!==undefined && prior.timer.revision!==revision) return prior;
        if (prior.timer.status==="running" && now+1000<this.seen) throw new Error("CLOCK");
        const next=transition(prior,action,now,data.settings[0]);
        changed=next!==prior;
        completed=changed && next.timer.status==="completed" && !!prior.timer.run;
        return next;
      });
      if (!this.alive) return;
      this.seen=now;
      this.publish({book,ready:true,problem:""});
      if (!changed && action.type==="reset" && revision!==book.timer.revision)
        this.notify("The timer changed. Review it before resetting.");
      if (changed) this.channel?.postMessage("timer");
      if (completed) {
        this.notify(book.timer.mode==="focus"?"Break complete":"Focus complete · Time to rest");
        if (!book.timer.muted) this.sound.play();
      }
      if (book.pending.length && !this.retry) void this.flush();
    } catch(error) {
      const code=error instanceof Error?error.message:"";
      if (code==="CLOSED") return this.publish({ready:false,problem:"Timer data was cleared in another tab. Reload to continue."});
      this.publish({problem:code==="CLOCK"?clockWarning:code==="LIMIT"?
        "Pause limit reached. Reset to save your study time.":storageWarning});
    }
  };
  send=(action:Action,revision=this.state.book.timer.revision)=>{
    if (!this.state.ready || this.state.busy) return;
    const {muted}=this.state.book.timer;
    if ((action.type==="mute" && muted) || (!muted && ["start","resume"].includes(action.type))) this.sound.enable();
    this.publish({busy:true});
    void this.apply(action,revision).finally(()=>this.publish({busy:false}));
  };
  private check=async()=>{
    if (this.checking) return;
    this.checking=true;
    try {await this.apply({type:"check"});} finally {this.checking=false;}
  };
  private tick=()=>{
    const end=target(this.state.book.timer);
    if (end===null || this.state.problem) return;
    const now=Date.now();
    if (now>=end || now<this.seen-1000) void this.check();
    else this.seen=Math.max(now,this.seen);
  };
  private wake=()=>{
    if (document.hidden) return;
    this.retryNow();
  };
  retryNow=()=>{
    window.clearTimeout(this.retry);
    this.retry=undefined;
    void this.check();
  };
  review=async()=>{
    if (!this.state.book.conflicts.length) return this.retryNow();
    try {
      // Manual review lets a corrected relationship or acknowledged record sync.
      await this.repo.refresh();
      const book=await changeBook(this.owner,current=>{
        if (!current) throw new Error("CLOSED");
        return {...current,conflicts:[]};
      });
      this.publish({book});
      this.retryNow();
    } catch {this.publish({sync:"Check your connection and try again."});}
  };
  private flush=async()=>{
    if (this.sending || !this.alive) return;
    if (!navigator.onLine) {this.publish({sync:"Offline · saved on this device"});return;}
    this.sending=true;
    try {
      await navigator.locks.request("bloom-sync-"+this.owner,async()=>{
        while (this.alive) {
          const current=await changeBook(this.owner,existing=>{
            if (!existing) throw new Error("CLOSED");
            return existing;
          });
          const item=current.pending.find(s=>!current.conflicts.includes(s.id));
          if (!item || !this.alive) {
            this.publish({book:current,sync:""});
            return;
          }
          this.publish({sync:"Syncing…"});
          const {id,...fields}=item;
          let confirmed=false;
          try {
            const saved=await this.repo.get("sessions",id) ??
              await this.repo.save("sessions",fields,undefined,undefined,{id,operation:id});
            confirmed=matches(item,saved);
          } catch(error) {
            if (!(error instanceof SaveError) ||
              !["CONFLICT","INVALID_INPUT","INVALID_REFERENCE","INVALID_SUBJECT","DIVERGENT_DUPLICATES"].includes(error.message)) throw error;
          }
          const book=await changeBook(this.owner,existing=>{
            if (!existing) throw new Error("CLOSED");
            return settle(existing,item,confirmed);
          });
          this.failures=0;
          this.publish({book,sync:""});
          this.channel?.postMessage(confirmed?"synced":"timer");
        }
      });
    } catch {
      if (this.alive) {
        this.publish({sync:"Saved here · waiting to sync"});
        this.retry=window.setTimeout(this.retryNow,retryDelay(this.failures++));
      }
    } finally {this.sending=false;}
  };
  start=()=>{
    this.alive=true;
    if (!this.owner || !navigator.locks || typeof BroadcastChannel==="undefined") {
      this.publish({problem:storageWarning});
      return ()=>{this.alive=false;};
    }
    this.channel=new BroadcastChannel("bloom-timer-"+this.owner);
    this.channel.onmessage=event=>{
      if (event.data==="synced" || event.data==="settings") void this.repo.refresh().catch(()=>{});
      void this.check();
    };
    void this.check();
    const tick=window.setInterval(this.tick,250);
    document.addEventListener("visibilitychange",this.wake);
    window.addEventListener("focus",this.wake);
    window.addEventListener("pageshow",this.wake);
    window.addEventListener("online",this.retryNow);
    return ()=>{
      this.alive=false;
      this.channel?.close();
      this.sound.close();
      window.clearTimeout(this.retry);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange",this.wake);
      window.removeEventListener("focus",this.wake);
      window.removeEventListener("pageshow",this.wake);
      window.removeEventListener("online",this.retryNow);
    };
  };
  announceSettings=()=>this.channel?.postMessage("settings");
}
