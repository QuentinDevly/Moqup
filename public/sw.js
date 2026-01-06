// Moqup Service Worker
// Version: 1.0.0

const CACHE_VERSION = 'moqup-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
const OFFLINE_QUEUE = 'moqup-offline-queue';

// Static assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/offline',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

// Cache strategies
const CACHE_STRATEGIES = {
  // Cache first, then network (for static assets)
  cacheFirst: async (request, cacheName) => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response('Offline', { status: 503 });
    }
  },

  // Network first, then cache (for dynamic content)
  networkFirst: async (request, cacheName) => {
    const cache = await caches.open(cacheName);

    try {
      const response = await fetch(request);
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;

      // Return offline page for navigation requests
      if (request.mode === 'navigate') {
        return cache.match('/offline');
      }

      return new Response('Offline', { status: 503 });
    }
  },

  // Stale while revalidate (for assets that can be slightly outdated)
  staleWhileRevalidate: async (request, cacheName) => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);

    const fetchPromise = fetch(request).then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    }).catch(() => null);

    return cached || fetchPromise;
  },
};

// Install event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith('moqup-') && !key.startsWith(CACHE_VERSION))
          .map((key) => {
            console.log('[SW] Removing old cache:', key);
            return caches.delete(key);
          })
      );
    })
  );
  self.clients.claim();
});

// Fetch event
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // Skip non-GET requests (they go to the background sync queue)
  if (request.method !== 'GET') {
    return;
  }

  // API requests - network first
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(CACHE_STRATEGIES.networkFirst(request, DYNAMIC_CACHE));
    return;
  }

  // Image requests - cache first
  if (
    request.destination === 'image' ||
    url.pathname.match(/\.(png|jpg|jpeg|gif|webp|svg|ico)$/i)
  ) {
    event.respondWith(CACHE_STRATEGIES.cacheFirst(request, IMAGE_CACHE));
    return;
  }

  // Static assets - cache first
  if (
    url.pathname.match(/\.(js|css|woff2?|ttf|eot)$/i) ||
    url.pathname.startsWith('/_next/static/')
  ) {
    event.respondWith(CACHE_STRATEGIES.cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Navigation and other requests - network first
  event.respondWith(CACHE_STRATEGIES.networkFirst(request, DYNAMIC_CACHE));
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag);

  if (event.tag === 'sync-annotations') {
    event.waitUntil(syncAnnotations());
  }

  if (event.tag === 'sync-files') {
    event.waitUntil(syncFiles());
  }
});

// Sync annotations created offline
async function syncAnnotations() {
  try {
    const db = await openDB();
    const tx = db.transaction(OFFLINE_QUEUE, 'readwrite');
    const store = tx.objectStore(OFFLINE_QUEUE);
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = async () => {
        const items = request.result.filter((item) => item.type === 'annotation');

        for (const item of items) {
          try {
            const response = await fetch(item.url, {
              method: item.method,
              headers: item.headers,
              body: JSON.stringify(item.body),
            });

            if (response.ok) {
              // Remove from queue
              store.delete(item.id);

              // Notify clients
              self.clients.matchAll().then((clients) => {
                clients.forEach((client) => {
                  client.postMessage({
                    type: 'SYNC_SUCCESS',
                    item: item,
                  });
                });
              });
            }
          } catch (error) {
            console.error('[SW] Sync failed for item:', item.id, error);
          }
        }

        resolve();
      };

      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('[SW] Sync annotations error:', error);
  }
}

// Sync files uploaded offline
async function syncFiles() {
  try {
    const db = await openDB();
    const tx = db.transaction(OFFLINE_QUEUE, 'readwrite');
    const store = tx.objectStore(OFFLINE_QUEUE);
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = async () => {
        const items = request.result.filter((item) => item.type === 'file');

        for (const item of items) {
          try {
            const response = await fetch(item.url, {
              method: 'POST',
              body: item.formData,
            });

            if (response.ok) {
              store.delete(item.id);

              self.clients.matchAll().then((clients) => {
                clients.forEach((client) => {
                  client.postMessage({
                    type: 'SYNC_SUCCESS',
                    item: item,
                  });
                });
              });
            }
          } catch (error) {
            console.error('[SW] Sync failed for file:', item.id, error);
          }
        }

        resolve();
      };

      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('[SW] Sync files error:', error);
  }
}

// IndexedDB helper
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('moqup-offline', 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(OFFLINE_QUEUE)) {
        db.createObjectStore(OFFLINE_QUEUE, { keyPath: 'id' });
      }
    };
  });
}

// Push notifications
self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();

  const options = {
    body: data.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: data.data || {},
    actions: data.actions || [],
    tag: data.tag || 'moqup-notification',
    renotify: data.renotify || false,
    requireInteraction: data.requireInteraction || false,
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const { action, data } = event.notification;
  let url = '/dashboard';

  if (action === 'view' && data.url) {
    url = data.url;
  } else if (data.url) {
    url = data.url;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      // Try to focus an existing window
      for (const client of clients) {
        if (client.url.includes(url) && 'focus' in client) {
          return client.focus();
        }
      }
      // Open new window if no match
      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
    })
  );
});

// Message handler for communication with the app
self.addEventListener('message', (event) => {
  const { type, payload } = event.data;

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;

    case 'CACHE_URLS':
      event.waitUntil(
        caches.open(DYNAMIC_CACHE).then((cache) => {
          return cache.addAll(payload.urls);
        })
      );
      break;

    case 'CLEAR_CACHE':
      event.waitUntil(
        caches.keys().then((keys) => {
          return Promise.all(
            keys.filter((key) => key.startsWith('moqup-')).map((key) => caches.delete(key))
          );
        })
      );
      break;

    case 'ADD_TO_QUEUE':
      event.waitUntil(
        openDB().then((db) => {
          const tx = db.transaction(OFFLINE_QUEUE, 'readwrite');
          const store = tx.objectStore(OFFLINE_QUEUE);
          store.add(payload);
        })
      );
      break;

    case 'GET_QUEUE_COUNT':
      openDB().then((db) => {
        const tx = db.transaction(OFFLINE_QUEUE, 'readonly');
        const store = tx.objectStore(OFFLINE_QUEUE);
        const request = store.count();

        request.onsuccess = () => {
          event.source.postMessage({
            type: 'QUEUE_COUNT',
            count: request.result,
          });
        };
      });
      break;
  }
});

console.log('[SW] Service Worker loaded');
