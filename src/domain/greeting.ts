import type {Preferences} from "./repository";

export function localClock(now:Date,zone:string) {
  return new Intl.DateTimeFormat("en-GB",{timeZone:zone,hourCycle:"h23",hour:"2-digit",minute:"2-digit"}).format(now);
}

export function greeting({nickname,greeting}:Pick<Preferences,"nickname"|"greeting">,clock:string) {
  const opening=greeting==="hello"?"Hello":greeting==="welcome"?"Welcome back":
    clock<"12:00"?"Good morning":clock<"18:00"?"Good afternoon":"Good evening";
  return opening+", "+nickname+"!";
}
