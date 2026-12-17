// Bump this name whenever a file in the public recovery bundle changes.
// Leave the new worker waiting until the last controlled window closes.
const version = "bloom-public-v2";
// Only known planner paths are navigable, even for malformed push data.
function destination(path) {
  return ["/", "/calendar", "/tasks", "/notifications"].includes(path) ? path : "/";
}

self.addEventListener("push", event => {
  let message;
  try { message = event.data?.json(); } catch { /* Always present a visible notification. */ }
  const body = typeof message?.body === "string" && message.body.trim()
    ? message.body.slice(0, 200) : "You have a reminder in Bloom.";
  event.waitUntil(self.registration.showNotification("Bloom", {
    body, icon: "/icons/bloom-192.png",
    tag: typeof message?.tag === "string" ? message.tag.slice(0, 32) : undefined,
    data: {path: destination(message?.route)},
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = new URL(destination(event.notification.data?.path), self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    // Never navigate an unrelated open window away from an unsaved edit.
    const existing = windows.find(client => client.url === url);
    if (existing) return existing.focus();
    return self.clients.openWindow(url);
  })());
});
const files = [
  "/offline.html", "/offline.css", "/offline.js",
  "/icons/bloom-192.png", "/icons/bloom-512.png",
  "/icons/maskable-512.png", "/icons/apple-touch-icon.png",
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    const entries = await Promise.all(files.map(async path => {
      const request = new Request(new URL(path, self.location.origin), {
        credentials: "omit", cache: "reload", redirect: "error", referrerPolicy: "no-referrer",
      });
      const response = await fetch(request);
      const type = response.headers.get("content-type")?.split(";")[0];
      const expected = path.endsWith(".png") ? ["image/png"] : path.endsWith(".js") ?
        ["text/javascript","application/javascript"] : path.endsWith(".css") ? ["text/css"] : ["text/html"];
      if (!response.ok || !expected.includes(type) || response.redirected ||
          response.headers.get("x-bloom-public") !== "recovery") throw new Error("Missing public resource");
      return [request,response];
    }));
    await Promise.all(entries.map(([request,response]) => cache.put(request,response)));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("bloom-public-") && key !== version)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin ||
      request.headers.has("authorization") ||
      /^\/(api|auth|oauth|login|_next)(\/|$)/.test(url.pathname)) return;

  if (!url.search && files.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname,{cacheName:version}).then(hit => hit || fetch(request)));
  } else if (request.mode === "navigate") {
    // Honor server redirects and all HTTP statuses. Only a transport failure gets the neutral page.
    event.respondWith(fetch(request).catch(async () =>
      (await caches.match("/offline.html",{cacheName:version})) || Response.error()));
  }
});
