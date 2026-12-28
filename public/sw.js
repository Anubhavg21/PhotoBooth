const CACHE = 'kept-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const fresh = await fetch(event.request);
        if (fresh.ok && event.request.url.startsWith(self.location.origin)) {
          cache.put(event.request, fresh.clone());
        }
        return fresh;
      } catch {
        const cached = await cache.match(event.request);
        return cached || Response.error();
      }
    })
  );
});

let reminderTimer = 0;
let reminderState = {
  enabled: false,
  hour: 19,
  minute: 0,
  sentDay: null,
  prompt: 'Take a photo of something that feels like today',
};

function todayStamp(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function msUntilReminder(now = new Date()) {
  const target = new Date(now);
  target.setHours(reminderState.hour, reminderState.minute, 0, 0);
  return target.getTime() - now.getTime();
}

async function keptPageToday() {
  return new Promise((resolve) => {
    const request = indexedDB.open('click-and-keep');
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('keeps')) {
        db.close();
        resolve(false);
        return;
      }
      const getAll = db.transaction('keeps', 'readonly').objectStore('keeps').getAll();
      getAll.onsuccess = () => {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = start.getTime() + 24 * 60 * 60 * 1000;
        const found = (getAll.result || []).some(
          (keep) => keep && keep.createdAt >= start.getTime() && keep.createdAt < end
        );
        db.close();
        resolve(found);
      };
      getAll.onerror = () => {
        db.close();
        resolve(false);
      };
    };
  });
}

async function maybeNotify() {
  if (!reminderState.enabled) return;
  const stamp = todayStamp();
  if (reminderState.sentDay === stamp) return;
  if (msUntilReminder() > 0) return;
  if (await keptPageToday()) {
    reminderState.sentDay = stamp;
    return;
  }
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (windows.length > 0) {
    windows.forEach((client) => client.postMessage({ type: 'kept-reminder-due' }));
    return;
  }
  reminderState.sentDay = stamp;
  await self.registration.showNotification('Kept', {
    body: reminderState.prompt,
    tag: 'kept-quiet-reminder',
    data: { url: '/?make=today' },
  });
}

function armReminder() {
  clearTimeout(reminderTimer);
  if (!reminderState.enabled) return;
  const wait = msUntilReminder();
  reminderTimer = setTimeout(() => {
    maybeNotify().finally(() => {
      const untilTomorrow = new Date();
      untilTomorrow.setHours(24, 0, 5, 0);
      reminderTimer = setTimeout(armReminder, Math.max(1000, untilTomorrow.getTime() - Date.now()));
    });
  }, wait > 0 ? wait : 0);
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'kept-reminder-sync') return;
  reminderState = {
    enabled: data.prefs?.enabled === true,
    hour: Number.isFinite(data.prefs?.hour) ? data.prefs.hour : 19,
    minute: Number.isFinite(data.prefs?.minute) ? data.prefs.minute : 0,
    sentDay: data.sentDay || reminderState.sentDay,
    prompt: typeof data.prompt === 'string' && data.prompt ? data.prompt : reminderState.prompt,
  };
  armReminder();
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || '/?make=today';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) client.navigate(target);
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    })
  );
});
