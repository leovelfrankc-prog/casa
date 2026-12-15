// ============================================
// Service Worker para desarrollo
// ============================================

const URL_API = "https://script.google.com/macros/s/";

self.addEventListener("install", event => {
    console.log("SW instalado");
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    console.log("SW activado");
    event.waitUntil(clients.claim());
});

self.addEventListener("fetch", event => {
    const req = event.request;
    const esApi = req.url.includes(URL_API) || req.url.includes("script.googleusercontent.com");

    // No interceptar POST ni llamadas a Apps Script con caché
    if (req.method !== "GET" || esApi) {
        event.respondWith(
            fetch(req).catch(() => {
                if (esApi) {
                    return new Response(
                        JSON.stringify({
                            ok: false,
                            error: "Sin conexión con el servidor."
                        }),
                        {
                            status: 503,
                            headers: { "Content-Type": "application/json;charset=utf-8" }
                        }
                    );
                }
                return Response.error();
            })
        );
        return;
    }

    // Recursos estáticos (GET): red primero y respaldo en caché
    event.respondWith(
        fetch(req).catch(() => caches.match(req))
    );
});
