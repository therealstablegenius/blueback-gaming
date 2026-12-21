'use strict';
const CACHE='axiom-shell-v12';
const SHELL=['/casino-audio.js','/screen-fit.js','/doors.css','/stage.css','/stage.js','/blueback3d.js','/','/cabinet','/room','/lobby.css','/room.css','/club-api.js','/lobby.js','/room.js','/parlor-room.js','/ez-checkin.js','/ez-checkin.css','/media/opening-poster.webp','/media/rooms.webp','/styles.css','/app.js','/fleet-client.js','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('axiom-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  // Never cache balances, payout status, authenticated API requests or ledger data.
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!SHELL.includes(url.pathname))return;
  event.respondWith(fetch(event.request).catch(async()=>await caches.match(event.request)||Response.error()));
});

// Blueback member alerts (bb-notify.js): tapping one opens the estates
self.addEventListener('notificationclick',event=>{event.notification.close();const url=(event.notification.data&&event.notification.data.url)||'/estates';event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const c of list){if('focus'in c&&c.url.includes(url))return c.focus();}return self.clients.openWindow?self.clients.openWindow(url):undefined;}));});
