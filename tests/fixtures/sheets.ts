import type {Sheets,Grid} from "@/server/google/sheets";
import type {Tab} from "@/server/repositories/schema";
import {initialize} from "@/server/repositories/initialize";

export function fake() {
  const grids=new Map<Tab,Grid>();
  const client:Sheets={
    book:"fixture",
    async titles(){return [...grids.keys()];},
    async create(keys){for(const key of keys) grids.set(key,[]);},
    async read(keys){return keys.map(key=>structuredClone(grids.get(key)!));},
    async append(key,values){grids.get(key)!.push(...values);},
    async update(changes){
      for(const change of changes) {
        const [key,n]=change.range.split("!A");
        grids.get(key as Tab)![Number(n)-1]=change.values[0];
      }
    },
  };
  return {client,grids};
}
export const init=(c:Sheets)=>initialize(c,"Sample","Sample","Sample program");
