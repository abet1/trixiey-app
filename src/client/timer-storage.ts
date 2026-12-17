import {recoveryView} from "@/domain/recovery";
import type {TimerBook} from "@/domain/timer";

function open() {
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open("bloom-focus",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("workspaces");
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>resolve(request.result);
  });
}

// All tabs read and replace the timer and its queue as a single transaction.
// Never await a network operation inside this transaction.
export async function changeBook(owner:string,change:(book?:TimerBook)=>TimerBook) {
  const db=await open();
  try {
    return await new Promise<TimerBook>((resolve,reject)=>{
      const transaction=db.transaction("workspaces","readwrite");
      const store=transaction.objectStore("workspaces");
      const request=store.get(owner);
      let next:TimerBook;
      transaction.oncomplete=()=>resolve(next);
      transaction.onabort=()=>reject(transaction.error);
      request.onsuccess=()=>{
        try {
          next=change(request.result);
          if (next!==request.result) store.put(next,owner);
          store.put(recoveryView(next),"recovery-v1");
        } catch (error) {
          reject(error);
          transaction.abort();
        }
      };
    });
  } finally {db.close();}
}

export async function clearTimers() {
  const db=await open();
  try {
    await new Promise<void>((resolve,reject)=>{
      const transaction=db.transaction("workspaces","readwrite");
      transaction.objectStore("workspaces").clear();
      transaction.oncomplete=()=>resolve();
      transaction.onabort=()=>reject(transaction.error);
    });
  } finally {db.close();}
}
