import "server-only";
import type {Row} from "./schema.ts";
import type {Entity} from "../../domain/repository.ts";

export function releasedMessages(rows:Row<"Messages">[],today:string):Entity<"messages">[] {
  const available=rows.filter(m=>m.enabled && !m.archivedAt && (!m.showOn || m.showOn<=today))
    .sort((a,b)=>a.id.localeCompare(b.id,"en"));
  const daily=available.filter(m=>m.kind==="daily");
  const ordinal=Date.parse(today)/86400000;
  const note=available.find(m=>m.kind==="dated" && m.showOn===today)
    ?? (daily.length ? daily[((ordinal%daily.length)+daily.length)%daily.length] : undefined);
  const dedication=available.find(m=>m.kind==="dedication");
  const letters=available.filter(m=>m.kind==="letter" && m.showOn)
    .sort((a,b)=>b.showOn!.localeCompare(a.showOn!));

  return [note,dedication,...letters].flatMap(m=>{
    if (!m) return [];
    const {id,revision,createdAt,updatedAt,body,title}=m;
    const kind=m.kind==="dated"?"daily":m.kind;
    return [{id,revision,createdAt,updatedAt,body,title:title??"",kind,showOn:kind==="daily"?today:m.showOn}];
  });
}
