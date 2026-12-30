/* ملف الأوفلاين: الأيقونات والمانيفست بيتحفظوا وقت التثبيت، والصفحة الكبيرة (حوالي 20 ميجا)
   بتتحفظ في الخلفية أول ما التطبيق يفتح، عشان التثبيت ميستناش التحميل.
   لو غيّرت أي حاجة في الملفات، غيّر رقم VERSION تحت (v57-2, v57-3 ...) عشان النسخة الجديدة تحل محل القديمة. */
const VERSION = "v57-1";
const CACHE_NAME = "alam-vfd-" + VERSION;
const SHELL = "./index.html";

const PRECACHE = [
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./maskable-192.png",
  "./maskable-512.png",
  "./apple-touch-icon-180.png"
];

function cacheShell() {
  return caches.open(CACHE_NAME)
    .then((cache) => cache.match(SHELL).then((hit) => hit || cache.add(SHELL).catch(() => null)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => (k === CACHE_NAME ? null : caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

/* الصفحة بتقول للـsw بعد ما يشتغل: احفظ الصفحة الكبيرة. مش بنعملها وقت التثبيت
   عشان التثبيت ما يستناش الـ20 ميجا. */
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "cache-shell") {
    event.waitUntil(cacheShell());
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // فتح التطبيق: من الكاش الأول، ولو مش موجود نجيب من الشبكة ونحفظه
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match(SHELL).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(SHELL, copy));
        }
        return res;
      }).catch(() => caches.match("./")))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => hit);
    })
  );
});
