const V='finanze-1',L=['./','index.html','app.js','manifest.webmanifest','icon.svg','https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
oninstall=e=>e.waitUntil(caches.open(V).then(c=>c.addAll(L)));
onfetch=e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
