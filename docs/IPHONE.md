# Bloom on iPhone

## Install from Safari

Use the intended HTTPS site. Only install on a private device. In Safari, open the regular site address and check Home loads. Anyone who can reach the site can read and edit the planner. Finish or reset any running focus timer and wait for pending sessions to sync in Safari first.

1. Open Safari’s Share menu. On some layouts tap More first.
2. Choose **Add to Home Screen**. If missing, choose Edit Actions and add it.
3. Switch on **Open as Web App** when offered. Keep the name Bloom and tap Add.
4. Open the flower icon online. Choose Settings and check for **Standalone app** and **Offline recovery ready** before relying on offline recovery. The installation guide is available in Settings.

These steps follow [Apple’s Safari instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios). Bloom uses the root manifest ID and standalone display mode described by [WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). No automatic install prompt is required.

## Returning to Bloom

The Home Screen icon opens Home directly. Old login bookmarks redirect there as well. No invitation or device cookie is needed. Safari and installed apps have separate local timers. Let pending sessions sync in the original context before switching. Settings can clear local timers, which discards unsynced sessions and leaves the shared planner accessible.

## Offline limits and updates

- In a loaded planner, the timer continues locally. The device clock is authoritative. Keep the device time accurate. Planner edits need a connection. Keep the draft open and retry after reconnecting. Navigation can leave the draft.
- A cold offline launch after a successful online setup shows the neutral recovery page. It displays remaining time or pending status only. This is visible to someone using the device. Timer controls and academic data require reopening the shared planner online. When time reaches zero, the original timer remains recoverable in IndexedDB. The next online load finalizes the session once at the original deadline. A paused timer remains paused. No automatic cycles start.
- Reconnection retries the current navigation. Tap Try again if the network still fails or the OS missed the connection change. Verify Focus shows Synced before removing the app or clearing data. iOS can suspend scripts and audio. [WebKit storage can be evicted](https://webkit.org/blog/14403/updates-to-storage-policy/) and unsynced work can be lost.
- When an update is waiting, save open edits, check sync and close all Bloom windows for that installation, then reopen online. Updates leave the timer store alone.

## Production verification

Use Node 24. Verify package.json and npm prefix. Build with `npm.cmd run build`, then use `npm.cmd run start` on the configured origin. Development mode does not register the worker. Use separate origins for development and production previews to avoid an existing worker controlling local development. HTTPS is required on the iPhone. A laptop's plain HTTP LAN address is insufficient.

The [Next.js PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps) covers manifest registration, worker response headers and secure deployment. Keep the worker at /sw.js. Bump the bloom-public-v number in public/sw.js and update the cache tests whenever the offline resources change. Deploy all assets and the worker together. Retain compatible IndexedDB data across releases. Check that the host preserves the public recovery marker, JavaScript and image types, worker no-store and CSP headers, and private response no-store headers. Use a new version when rolling back a bundle. Never clear site data as an update mechanism.

## Physical device checks still required

Playwright exercises browser behavior and simulates standalone detection. It cannot establish these iOS outcomes. Test with synthetic data on an authorized staging origin.

- Install using Safari. Inspect icon cropping, name, app switcher and status bar. Launch twice, force quit, restart the phone and verify direct entry on each launch. Check legacy bookmarks, local timer clearing, in-scope navigation and external link handling.
- Check [safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) on notched and small screens. Rotate with a bottom sheet open. Type in the lowest field with the native keyboard, use date and time pickers, dismiss the keyboard and check that the dock returns. Check edge gestures, scroll bounce, zoom, large text, VoiceOver and reduced motion.
- Start a short focus session, lock, suspend, force quit and reopen offline in airplane mode. Check countdown and pause restoration. Pass the deadline and reconnect. Verify exactly one synced record. Repeat with a pending session across a worker update. Test storage pressure separately with disposable records.
- Inspect Cache Storage in Safari Web Inspector. Expect only three recovery files and four public icons in the Bloom cache. Verify a waiting update leaves an open draft and timer undisturbed and removes obsolete Bloom caches only after activation.
