import "server-only";
import type { Sheets,Grid } from "../google/sheets.ts";
import { check,decodeRow,encodeRow,headers,naturalKey,StoreError,digest,legacyDigest,v2Digest,v3Digest,v4Digest,type Tab,type Row } from "./schema.ts";

export type Located<K extends Tab> = { row:Row<K>; positions:number[] };
export type Tables = { [K in Tab]: Map<string,Located<K>> };
export const occupied=(cells:unknown[])=>cells.some(c=>c!=="" && c!=null);

export function decodeTable<K extends Tab>(book:string,tab:K,grid:Grid) {
  check(JSON.stringify(grid[0])===JSON.stringify(headers(tab)),"MIGRATION_REQUIRED");
  const records = new Map<string,Located<K>>();
  grid.slice(1).forEach((cells,i)=>{
    if (!occupied(cells)) return;
    const row=decodeRow(tab,cells);
    check(naturalKey(book,tab,row)===row.id,"INVALID_LOGICAL_ID");
    const match=records.get(row.id);
    if (match) {
      // An immutable session has one identity even if delivery metadata differs.
      const comparable=tab==="FocusSessions"
        ? {...row,createdAt:match.row.createdAt,updatedAt:match.row.updatedAt,lastMutationId:match.row.lastMutationId}
        : row;
      check(JSON.stringify(comparable)===JSON.stringify(match.row),"DIVERGENT_DUPLICATES",409);
      match.positions.push(i+2);
    } else records.set(row.id,{row,positions:[i+2]});
  });
  if (tab==="SchemaMeta") {
    const versions=[...records.values()] as Located<"SchemaMeta">[];
    const markers=[["initial-v1",legacyDigest],["academics-v2",v2Digest],["calendar-v3",v3Digest],["focus-v4",v4Digest],["personalization-v5",digest]];
    let previous=0;
    for(const {row} of versions) {
      const expected=markers[row.version-1];
      check(expected && row.version>previous && row.migrationKey===expected[0] &&
        row.headerDigest===expected[1],"MIGRATION_REQUIRED");
      previous=row.version;
    }
    check(previous===5,"MIGRATION_REQUIRED");
  }
  return records;
}

export async function load<K extends Tab>(client:Sheets,keys:readonly K[]):Promise<Pick<Tables,K>> {
  const grids=await client.read([...keys]);
  return Object.fromEntries(keys.map((tab,i)=>[tab,decodeTable(client.book,tab,grids[i])])) as Pick<Tables,K>;
}

export class Worksheet<K extends Tab> {
  client:Sheets;
  key:K;
  constructor(client:Sheets,key:K) {this.client=client;this.key=key;}
  async rows():Promise<Map<string,Located<K>>> {
    const keys=[...new Set<Tab>(["SchemaMeta",this.key])];
    const tables=await load(this.client,keys);
    return tables[this.key] as Map<string,Located<K>>;
  }
  async get(id:string) {return (await this.rows()).get(id)?.row;}
  async list() {return [...(await this.rows()).values()].map(entry=>entry.row);}

  async put(row:Row<K>,expected:number|null):Promise<Row<K>> {
    const cells=encodeRow(this.key,row);
    check(naturalKey(this.client.book,this.key,row)===row.id,"INVALID_LOGICAL_ID");
    const existing=(await this.rows()).get(row.id);
    if (existing?.row.lastMutationId===row.lastMutationId) {
      check(JSON.stringify(encodeRow(this.key,existing.row))===JSON.stringify(cells),"CONFLICT",409);
      return existing.row;
    }
    if (expected!==null) {
      check(existing,"NOT_FOUND",404);
      check(existing.row.revision===expected && existing.row.createdAt===row.createdAt,"STALE",412);
      check(this.key!=="FocusSessions" && this.key!=="SchemaMeta","IMMUTABLE",409);
    } else check(!existing,"CONFLICT",409);
    check(row.revision===(expected??0)+1,"STALE",412);
    let failure:unknown;
    try {
      if (existing) {
        await this.client.update(existing.positions.map(n=>({range:this.key+"!A"+n,values:[cells]})));
      } else await this.client.append(this.key,[cells]);
    } catch(error) {
      failure=error;
    }
    // Always reconcile by UUID, including timeouts. Never retry an append here.
    const stored=await this.get(row.id);
    if (stored && JSON.stringify(encodeRow(this.key,stored))===JSON.stringify(cells)) return stored;
    if (failure instanceof StoreError) throw failure;
    throw new StoreError(stored?409:503,stored?"CONFLICT":"WRITE_UNCONFIRMED");
  }
}
