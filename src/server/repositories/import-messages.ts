import "server-only";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import type {Sheets} from "../google/sheets.ts";
import {check,logicalId,parseRow,schema,type Row} from "./schema.ts";
import {Worksheet} from "./workbook.ts";

const {kind,title,body,showOn,enabled}=schema.Messages.shape;
const input=z.array(z.strictObject({
  key:z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),kind,title,body,showOn,enabled,
})).min(1);

export async function importMessages(client:Sheets,raw:unknown,apply=false) {
  const parsed=input.safeParse(raw);
  check(parsed.success,"INVALID_MESSAGE_FILE");
  await client.titles(); // Verify the workbook belongs to the configured environment.
  const sheet=new Worksheet(client,"Messages");
  const records=new Map((await sheet.list()).map(m=>[m.id,m]));
  const seen=new Set<string>();
  const pending:Row<"Messages">[]=[];
  const now=new Date().toISOString();
  for (const {key,...fields} of parsed.data) {
    const id=logicalId(client.book,"Messages",key);
    check(!seen.has(id),"DUPLICATE_MESSAGE_KEY");
    seen.add(id);
    const prev=records.get(id);
    check(!prev?.archivedAt,"ARCHIVED_MESSAGE_KEY");
    const row=parseRow("Messages",{...fields,id,createdAt:prev?.createdAt??now,updatedAt:now,
      archivedAt:null,revision:(prev?.revision??0)+1,lastMutationId:randomUUID()});
    if (prev && prev.kind===row.kind && prev.title===row.title && prev.body===row.body &&
        prev.showOn===row.showOn && prev.enabled===row.enabled) continue;
    pending.push(row);
    records.set(id,row);
  }
  const unique=new Set<string>();
  for (const m of records.values()) {
    if (!m.enabled || m.archivedAt || (m.kind!=="dedication" && m.kind!=="dated")) continue;
    const slot=m.showOn??"dedication";
    check(!unique.has(slot),"DUPLICATE_DEDICATION_OR_DATE");
    unique.add(slot);
  }
  // Disable replaced entries first. Each write reconciles its own stable UUID.
  if (apply) for (const row of pending.sort((a,b)=>Number(a.enabled)-Number(b.enabled))) {
    await sheet.put(row,row.revision===1?null:row.revision-1);
  }
  return pending.length;
}
