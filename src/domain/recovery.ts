import {elapsed,target,type TimerBook} from "./timer";

// No owner key, assignment, subject, phase, session ID or history in the offline view.
export function recoveryView({timer,pending}:TimerBook) {
  return {
    end:target(timer),
    paused:timer.run && timer.run.start===null
      ? Math.ceil((timer.run.plan-elapsed(timer,timer.last))/1000) : null,
    pending:pending.length>0,
  };
}
