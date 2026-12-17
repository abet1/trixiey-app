// Only the public countdown projection is readable here. Never open a workspace or send a session.
const panel = document.querySelector("section");
const timer = document.getElementById("time");
const statusLine = document.getElementById("status");
let snapshot;
let opening = false;

function display() {
  if (!snapshot || (!snapshot.pending && snapshot.end === null && snapshot.paused === null)) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  const seconds = snapshot.end === null ? snapshot.paused :
    Math.ceil(Math.max(0,snapshot.end - Date.now()) / 1000);
  timer.hidden = seconds === null;
  timer.textContent = seconds === null ? "" : [Math.floor(seconds / 60),seconds % 60]
    .map(value => String(value).padStart(2,"0")).join(":");
  const label = seconds === null ? "" : seconds === 0 ? "Time’s up. " :
    snapshot.paused !== null ? "Timer paused. " : "Timer running. ";
  const next = label + (seconds === 0 || snapshot.pending ?
    "Reconnect to sync your session." : "Reconnect to use timer controls.");
  if (statusLine.textContent !== next) statusLine.textContent = next;
}

function restore() {
  if (opening || document.hidden) return;
  opening = true;
  function finish(value) {
    opening = false;
    snapshot = value;
    display();
  }
  try {
    const request = indexedDB.open("bloom-focus",1);
    request.onupgradeneeded = () => request.transaction.abort(); // No existing timer store.
    request.onerror = () => finish();
    request.onsuccess = () => {
      const db = request.result;
      try {
        const read = db.transaction("workspaces").objectStore("workspaces").get("recovery-v1");
        read.onsuccess = () => finish(read.result);
        read.onerror = () => finish();
      } catch { finish(); } finally { db.close(); }
    };
  } catch { finish(); }
}

function retry() {
  if (location.pathname === "/offline.html") location.replace("/");
  else location.reload();
}
document.querySelector("button").addEventListener("click",retry);
window.addEventListener("online",retry);
window.addEventListener("pageshow",restore);
window.addEventListener("storage",event => {
  if (event.key === "bloom-clear-timers") restore();
});
document.addEventListener("visibilitychange",restore);
setInterval(display,500);
setInterval(restore,10000);
restore();
