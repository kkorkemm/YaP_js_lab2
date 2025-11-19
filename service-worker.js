const CACHE_NAME = 'password-manager-v1';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './iconka.png',
  './style.css',
  './script.js'
];

self.addEventListener('install', event => {
  console.log('SW: Installed');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('SW: Activated');
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  event.respondWith(
    fetch(event.request).catch(error => {
      console.log('Fetch failed, returning fallback:', error);
      return new Response('', { 
        status: 200,
        headers: { 'Content-Type': 'text/plain' }
      });
    })
  );
});