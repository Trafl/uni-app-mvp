// F11.2 — service worker próprio (injectManifest): precache do shell,
// fallback de navegação e cache de runtime das respostas GET do
// Supabase para o app abrir offline com o último estado.
//
// As rotas do Supabase são tratadas à mão (e não via workbox
// NetworkFirst): na prática o cache.put do workbox não gravava
// respostas cross-origin neste setup — o handler manual registra o
// erro em vez de falhar em silêncio.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

// F21.5: a versão nova espera até o app mandar assumir (src/features/atualizacao),
// na hora em que recarregar não perde o que a pessoa está escrevendo.
self.addEventListener('message', (evento) => {
  if (evento.data?.tipo === 'assumir') void self.skipWaiting();
});

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

const CACHE_REST = 'supabase-rest';
const CACHE_STORAGE = 'supabase-storage';
const CACHE_CENAS = 'cenas';
const EXPIRA_REST_MS = 7 * 24 * 60 * 60 * 1000;
const EXPIRA_STORAGE_MS = 30 * 24 * 60 * 60 * 1000;
const EXPIRA_CENAS_MS = 90 * 24 * 60 * 60 * 1000;

async function guardarComValidade(cacheName, request, clonado, validadeMs) {
  try {
    const cache = await caches.open(cacheName);
    const headers = new Headers(clonado.headers);
    headers.set('x-cacheado-em', String(Date.now()));
    const paraGuardar = new Response(clonado.body, {
      status: clonado.status,
      statusText: clonado.statusText,
      headers,
    });
    await cache.put(request, paraGuardar);
    // Limpeza simples: remove entradas vencidas na mesma gravação.
    const chaves = await cache.keys();
    const agora = Date.now();
    const velhas = (await Promise.all(
      chaves.map(async (chave) => {
        const entrada = await cache.match(chave);
        return entrada && agora - Number(entrada.headers.get('x-cacheado-em') ?? 0) > validadeMs ? chave : null;
      }),
    )).filter(Boolean);
    await Promise.all(velhas.map((chave) => cache.delete(chave)));
  } catch {
    // Cache é best-effort: falha aqui nunca pode quebrar a resposta.
  }
}

async function responderComCache(cacheName, request, validadeMs) {
  try {
    const rede = await fetch(request);
    // Clona ANTES de devolver: depois que a página consome o corpo,
    // clone() lança "Response body is already used".
    if (rede.ok) void guardarComValidade(cacheName, request, rede.clone(), validadeMs);
    return rede;
  } catch {
    const cache = await caches.open(cacheName);
    const guardada = await cache.match(request);
    if (guardada) return guardada;
    throw new Error('Sem rede e sem cache.');
  }
}

// Cenas das abas (F16.7): fora do pré-cache, guardadas quando a aba abre. O nome
// do arquivo muda com o conteúdo, então a cópia guardada vale sem perguntar à rede.
async function responderDoCache(cacheName, request, validadeMs) {
  const cache = await caches.open(cacheName);
  const guardada = await cache.match(request);
  return guardada ?? responderComCache(cacheName, request, validadeMs);
}

// Respostas de erro (4xx/5xx) não entram no cache — só 2xx.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const caminho = new URL(request.url).pathname;
  if (request.method !== 'GET') return;
  // O chat tem histórico próprio, com validade (historico.ts): sem cópia aqui.
  if (caminho === '/rest/v1/mensagens_chat') return;
  if (/^\/rest\/v1\//.test(caminho)) {
    event.respondWith(responderComCache(CACHE_REST, request, EXPIRA_REST_MS));
  } else if (/^\/storage\/v1\//.test(caminho)) {
    event.respondWith(responderComCache(CACHE_STORAGE, request, EXPIRA_STORAGE_MS));
  } else if (/^\/assets\/.+\.webp$/.test(caminho)) {
    event.respondWith(responderDoCache(CACHE_CENAS, request, EXPIRA_CENAS_MS));
  }
});
