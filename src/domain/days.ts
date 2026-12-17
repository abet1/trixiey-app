// Represent a civil date at UTC midnight so device timezone and DST cannot shift the grid.
export function dayReader(zone:string) {
  const formatter=new Intl.DateTimeFormat("en-CA",{
    timeZone:zone,day:"2-digit",month:"2-digit",year:"numeric",
  });
  return (instant:number|Date)=>{
    const parts=formatter.formatToParts(instant);
    const get=(part:string)=>Number(parts.find(p=>p.type===part)?.value);
    return Date.UTC(get("year"),get("month")-1,get("day"));
  };
}

export function civilDay(now: Date, zone: string) {
  return dayReader(zone)(now);
}

export function formatDay(day: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(day);
}

export const offset = (day: number, days: number) => day + days * 86400000;

export function weekOf(day: number, sunday: boolean) {
  const index = (new Date(day).getUTCDay() + (sunday ? 0 : 6)) % 7;
  return Array.from({length: 7}, (_, i) => offset(day, i - index));
}

export function changeMonth(day: number, delta: number) {
  const date = new Date(day);
  const month = date.getUTCMonth() + delta;
  const year = date.getUTCFullYear();
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(last, date.getUTCDate()));
}
