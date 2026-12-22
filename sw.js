/**
 * Araij Manager Pro - PWA Service Worker (100% Offline Engine)
 * v4.4 — Fixed: API exclusion, Background Sync, proper cache strategy
 */

const CACHE_NAME = 'araij-manager-v8.4.2';
const CORE_ASSETS = [
  '/app',
  '/parent',
  './index.html',
  './parent-portal.html',
  './app.js',
  './data.js',
  './tailwind.min.js',
  './lucide.min.js',
  './chart.min.js',
  './html2pdf.bundle.min.js',
  './qrcode.min.js',
  './cairo-regular.ttf',
  './cairo-semibold.ttf',
  './cairo-bold.ttf',
  './manifest.json',
  './logo.png',
  './icon-192.png',
  './icon-512.png',
  './icon.svg'
];

const IMMUTABLE_EXT = /\.(?:min\.js|ttf|woff2?|png|jpe?g|svg|ico|webp)(?:\?.*)?$/i;

function fetchWithTimeout(req, ms = 2500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('sw-network-timeout')), ms);
    fetch(req).then(
      (res) => { clearTimeout(timer); resolve(res); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

// External fonts to pre-cache
const CDN_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&family=Tajawal:wght@400;500;700;800&display=swap'
];

// ✅ مسارات يجب استثناؤها من الكاش دائماً (API calls تُعيد دايماً من الشبكة)
const BYPASS_CACHE_PATTERNS = [
  /\/api\//,
  /\/ws$/,
  /script\.google\.com/,
  /docs\.google\.com/,
  /railway\.app\/api/
];

function shouldBypassCache(url) {
  return BYPASS_CACHE_PATTERNS.some(pattern => pattern.test(url));
}

// 1. INSTALL EVENT - Pre-cache core files
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[ServiceWorker] Pre-caching core offline assets...');
      
      // Cache local core assets
      try {
        await cache.addAll(CORE_ASSETS);
      } catch (err) {
        console.warn('[ServiceWorker] Core asset caching note:', err);
        // Cache individually to avoid one failure killing all
        for (const asset of CORE_ASSETS) {
          try { await cache.add(asset); } catch(e) {}
        }
      }

      // Try caching CDN assets gracefully
      for (const url of CDN_ASSETS) {
        try {
          const res = await fetch(url, { mode: 'cors' });
          if (res && res.ok) {
            await cache.put(url, res);
          }
        } catch (e) {
          console.warn('[ServiceWorker] CDN cache skipped for:', url);
        }
      }
    })
  );
});

// 2. ACTIVATE EVENT - Clean up outdated caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[ServiceWorker] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. FETCH EVENT - Network-First مع استثناء الـ API routes
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // ✅ FIX: تجاهل غير GET requests
  if (req.method !== 'GET') return;

  const url = req.url;

  // Let native browser / Android Custom Tabs PDF viewer fetch PDF streams directly without ServiceWorker interception
  if (url.includes('/pdf-report/')) return;

  // ✅ FIX: API calls و WebSocket تُعيد دائماً من الشبكة — لا كاش أبداً
  if (shouldBypassCache(url)) {
    event.respondWith(
      fetch(req).catch(() => {
        // إذا فشل الـ API وهو أوفلاين، نرجع response فارغ مناسب
        if (url.includes('/api/students') || url.includes('/api/get_students')) {
          return new Response(JSON.stringify({ status: 'offline', students: [], count: 0 }), {
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return new Response(JSON.stringify({ status: 'offline' }), {
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  // ✅ Immutable vendor libraries, fonts & images: Cache-First (instant <10ms load online & offline)
  if (IMMUTABLE_EXT.test(url)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // ✅ TRUE OFFLINE-FIRST (Stale-While-Revalidate):
  // Open in <50ms directly from phone cache with ZERO internet needed, and silently update in background when online!
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const bgUpdate = fetchWithTimeout(req, 4000)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(bgUpdate);
        return cached;
      }

      return bgUpdate.then(async (netRes) => {
        if (netRes) return netRes;
        if (req.mode === 'navigate') {
          const isParent = url.includes('/parent');
          if (isParent) {
            return (await caches.match('/parent')) || (await caches.match('./parent-portal.html'));
          }
          return (await caches.match('/app')) || (await caches.match('./index.html'));
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      });
    })
  );
});

// Helper: Direct Headless IndexedDB Queue Flush inside Service Worker (works even when app/tab is CLOSED on Android Chrome/PWA!)
function swOpenVaultDB() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('AraijOfflineVaultDB', 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = (ev) => resolve(ev.target.result);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

async function swIdbGet(db, key) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get(key);
      req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

async function swIdbSet(db, key, val) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

async function flushVaultHeadlessInSW() {
  const db = await swOpenVaultDB();
  if (!db) return;
  const queue = await swIdbGet(db, 'sync_queue');
  if (!Array.isArray(queue) || queue.length === 0) return;

  const remaining = [];
  let pendingLedger = await swIdbGet(db, 'pending_ledger');
  if (!Array.isArray(pendingLedger)) pendingLedger = [];
  let syncedCount = 0;

  for (const item of queue) {
    if (!item || !item.action) continue;
    const actorName = item.byUser || 'مشرف';
    let ok = false;
    try {
      if (item.action === 'offline_payment') {
        const resp = await fetch('/api/payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...(item.payload || {}), byUser: item.payload?.byUser || actorName })
        });
        if (resp.ok || resp.status === 404) {
          ok = true;
          if (item.payload?.txId) {
            pendingLedger = pendingLedger.filter(e => e.id !== item.payload.txId && e.txId !== item.payload.txId);
          }
        }
      } else if (item.action === 'offline_expense') {
        const resp = await fetch('/api/accounting/expense', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...(item.payload || {}), byUser: item.payload?.byUser || actorName })
        });
        if (resp.ok) {
          ok = true;
          if (item.payload?.txId) {
            pendingLedger = pendingLedger.filter(e => e.id !== item.payload.txId && e.txId !== item.payload.txId);
          }
        }
      } else {
        const resp = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: item.action,
            payload: item.payload,
            data: item.payload,
            byUser: actorName,
            sender: actorName,
            ...(item.payload || {})
          })
        });
        if (resp.ok) ok = true;
      }
    } catch (e) {
      ok = false;
    }

    if (ok) syncedCount++;
    else remaining.push(item);
  }

  await swIdbSet(db, 'sync_queue', remaining);
  await swIdbSet(db, 'pending_ledger', pendingLedger);
  console.log(`[ServiceWorker] Headless background sync finished: synced=${syncedCount}, remaining=${remaining.length}`);
  if (remaining.length > 0) {
    throw new Error('Retry remaining offline items later');
  }
}

// 4. ✅ BACKGROUND SYNC EVENT — يُرسل العمليات المتراكمة أوفلاين لما يرجع النت (حتى لو التطبيق مغلق!)
self.addEventListener('sync', (event) => {
  console.log('[ServiceWorker] Background sync triggered:', event.tag);

  if (event.tag === 'araij-offline-sync') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        if (clients && clients.length > 0) {
          clients.forEach((client) => {
            client.postMessage({ type: 'BACKGROUND_SYNC_TRIGGER', tag: 'araij-offline-sync' });
          });
          return;
        }
        // No open tab — flush directly from IndexedDB in the background!
        return flushVaultHeadlessInSW();
      })
    );
  }
});

// 5. ✅ PUSH NOTIFICATIONS (للإشعارات المستقبلية)
self.addEventListener('push', (event) => {
  if (!event.data) return;
  try {
    const data = event.data.json();
    const title = data.title || 'سنتر الارائج ⚡';
    const options = {
      body: data.body || 'تم تحديث البيانات',
      icon: './icon-192.png',
      badge: './icon-192.png',
      dir: 'rtl',
      lang: 'ar',
      vibrate: [100, 50, 150],
      data: { url: data.url || '/' }
    };
    event.waitUntil(self.registration.showNotification(title, options));
  } catch (e) {}
});

// فتح التطبيق عند الضغط على الإشعار
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(clients => {
      const existing = clients.find(c => c.url.includes(self.location.origin));
      if (existing) {
        existing.focus();
        existing.navigate(url);
      } else {
        self.clients.openWindow(url);
      }
    })
  );
});
