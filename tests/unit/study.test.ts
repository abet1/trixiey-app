import {describe,expect,it} from "vitest";
import {flowersFor,plotSize,qualifies,speciesAt} from "@/domain/study";
import type {Entity} from "@/domain/repository";

const start="2026-12-13T15:50:00.000Z";
const end="2026-12-13T16:15:00.000Z";
const stamp={createdAt:end,updatedAt:end,revision:1};

function session(id:string,change:Partial<Entity<"sessions">>={}):Entity<"sessions"> {
  return {...stamp,id,phase:"focus",plannedSeconds:1500,activeMs:1500000,segments:[[start,end]],endedAt:end,
    outcome:"completed",cycleIndex:1,subjectId:"biology",taskId:null,...change};
}

describe("garden flowers",()=>{
  it("requires exactly a full, completed focus with matching recorded time",()=>{
    expect(qualifies(session("a"))).toBe(true);
    const others=[
      session("b",{phase:"short"}),session("c",{phase:"long"}),
      session("d",{outcome:"abandoned",activeMs:90000,segments:[[start,"2026-12-13T15:51:30.000Z"]]}),
      session("e",{activeMs:1499999}),session("f",{plannedSeconds:0,activeMs:0}),
      session("g",{segments:[]}),session("h",{outcome:"abandoned"}),
    ];
    for(const other of others) expect(qualifies(other)).toBe(false);
    expect(flowersFor(others)).toEqual([]);
  });
  it("keeps one stable identity and species across duplicate imports, ties and long inactivity",()=>{
    const records=Array.from({length:52},(_,i)=>session(String(i).padStart(3,"0")));
    const a=flowersFor(records);
    const b=flowersFor([...records].reverse().concat(records));
    expect(b).toEqual(a);
    expect(b).toHaveLength(52);
    expect(b[0]).toEqual({id:"000",species:"Daisy"});
    expect(b[4].species).toBe("Tulip");
    expect(b[9].species).toBe("Sunflower");
    expect(plotSize).toBe(10);
  });
  it("applies species changes only at five and ten",()=>{
    expect([1,4,5,9,10,50].map(speciesAt)).toEqual(["Daisy","Daisy","Tulip","Tulip","Sunflower","Sunflower"]);
  });
  it("grows only from saved full sessions, in finish order",()=>{
    expect(flowersFor([])).toEqual([]);
    const later=session("a",{endedAt:"2026-12-14T16:15:00.000Z",
      segments:[["2026-12-14T15:50:00.000Z","2026-12-14T16:15:00.000Z"]]});
    const earlier=session("b");
    expect(flowersFor([later,earlier,earlier]).map(f=>f.id)).toEqual(["b","a"]);
  });
  it("grows a flower for a full session completed across a pause",()=>{
    const paused=session("a",{segments:[[start,"2026-12-13T15:55:00.000Z"],["2026-12-13T16:10:00.000Z",end]],
      activeMs:600000,plannedSeconds:600});
    expect(flowersFor([paused])).toHaveLength(1);
  });
});
