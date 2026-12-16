import "server-only";
import { JWT } from "google-auth-library";
import { z } from "zod";
import { check,StoreError,type Cell,type Tab } from "../repositories/schema.ts";

export type Grid = unknown[][];
export interface Sheets {
  book:string;
  titles():Promise<string[]>;
  create(tabs:Tab[]):Promise<void>;
  read(tabs:Tab[],inspect?:boolean):Promise<Grid[]>;
  update(changes:{range:string; values:Cell[][]}[]):Promise<void>;
  append(tab:Tab,values:Cell[][]):Promise<void>;
}

const config=z.object({
  BLOOM_ENV:z.enum(["development","production"]),
  BLOOM_SPREADSHEET_ID:z.string().regex(/^[a-zA-Z0-9_-]{20,150}$/),
  GOOGLE_SERVICE_ACCOUNT_EMAIL:z.email().endsWith(".iam.gserviceaccount.com"),
  GOOGLE_PRIVATE_KEY:z.string().min(100),
});
const responseSchema=z.object({valueRanges:z.array(z.object({values:z.array(z.array(z.unknown())).default([])}))});
const properties=z.object({properties:z.object({title:z.string()}),sheets:z.array(z.object({properties:z.object({title:z.string()})}))});

export async function requestJson(url:string,token:()=>Promise<string>,body?:unknown):Promise<unknown> {
  const attempts=body===undefined?3:1;
  for (let i=0;i<attempts;i++) {
    let timer:ReturnType<typeof setTimeout>|undefined;
    try {
      const bearer=await Promise.race([token(),new Promise<never>((_,reject)=>{
        timer=setTimeout(()=>reject(new Error()),8000);
      })]);
      const res=await fetch(url,{method:body===undefined?"GET":"POST",cache:"no-store",redirect:"error",
        headers:{Authorization:"Bearer "+bearer,"Content-Type":"application/json"},
        signal:AbortSignal.timeout(10000),body:body===undefined?undefined:JSON.stringify(body)});
      if (res.ok) return await res.json();
      if (res.status===429) throw new StoreError(429,"QUOTA");
      if (res.status>=500 || res.status===408) throw new StoreError(503,"TEMPORARY");
      throw new StoreError(503,"SHEETS_REJECTED");
    } catch(error) {
      const fault=error instanceof StoreError?error:new StoreError(503,"TEMPORARY");
      if (i+1===attempts || fault.message==="SHEETS_REJECTED") throw fault;
      await new Promise(resolve=>setTimeout(resolve,500*2**i+Math.random()*400));
    } finally {clearTimeout(timer);}
  }
  throw new StoreError(503,"TEMPORARY");
}

export function sheets(env:NodeJS.ProcessEnv):Sheets & {claimInvite(id:string):Promise<void>} {
  const result=config.safeParse(env);
  check(result.success,"STORAGE_UNAVAILABLE");
  const {BLOOM_ENV:stage,BLOOM_SPREADSHEET_ID:book,GOOGLE_SERVICE_ACCOUNT_EMAIL:email,GOOGLE_PRIVATE_KEY:key}=result.data;
  check(!env.VERCEL_ENV || (env.VERCEL_ENV==="production")===(stage==="production"),"ENVIRONMENT_MISMATCH");
  const client=new JWT({email,key:key.replaceAll("\\n","\n"),scopes:["https://www.googleapis.com/auth/spreadsheets"]});
  const base="https://sheets.googleapis.com/v4/spreadsheets/"+book;
  const call=(path:string,body?:unknown)=>requestJson(base+path,async()=>{
    const {token}=await client.getAccessToken();
    check(token,"TOKEN_UNAVAILABLE");
    return token;
  },body);
  return {
    book,
    async claimInvite(id) {
      check(z.uuidv4().safeParse(id).success);
      const metadata=z.object({
        properties:z.object({title:z.string()}),
        sheets:z.array(z.object({properties:z.object({title:z.string(),sheetId:z.int()})})),
      }).parse(await call("?fields=properties(title),sheets(properties(title,sheetId))"));
      check(metadata.properties.title===(stage==="production"?"Bloom_Database":"Bloom_Database_Dev"),"ENVIRONMENT_MISMATCH");
      const sheetId=metadata.sheets.find(s=>s.properties.title==="SchemaMeta")?.properties.sheetId;
      check(sheetId!==undefined,"INITIALIZE_DATABASE");
      // Sheets rejects an existing namedRangeId even across simultaneous requests.
      // The range only labels a header. No secret or academic cell is written.
      const marker="BloomInvite_"+id.replaceAll("-","");
      await call(":batchUpdate",{requests:[{addNamedRange:{namedRange:{
        namedRangeId:marker,name:marker,
        range:{sheetId,startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:1},
      }}}]});
    },
    async titles() {
      const result=properties.safeParse(await call("?fields=properties(title),sheets(properties(title))"));
      check(result.success,"INVALID_METADATA");
      check(result.data.properties.title===(stage==="production"?"Bloom_Database":"Bloom_Database_Dev"),"ENVIRONMENT_MISMATCH");
      return result.data.sheets.map(s=>s.properties.title);
    },
    async create(tabs) {
      await call(":batchUpdate",{requests:tabs.map(title=>({addSheet:{properties:{title}}}))});
    },
    async read(tabs,inspect=false) {
      if (!tabs.length) return [];
      const query=new URLSearchParams({valueRenderOption:inspect?"FORMULA":"UNFORMATTED_VALUE"});
      tabs.forEach(tab=>query.append("ranges","'"+tab+"'"));
      const result=responseSchema.safeParse(await call("/values:batchGet?"+query));
      check(result.success && result.data.valueRanges.length===tabs.length,"INVALID_RESPONSE");
      return result.data.valueRanges.map(r=>r.values);
    },
    async update(data) {
      if (data.length) await call("/values:batchUpdate",{valueInputOption:"RAW",data});
    },
    async append(tab,values) {
      await call("/values/"+encodeURIComponent("'"+tab+"'!A1")+":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS",{values});
    },
  };
}
