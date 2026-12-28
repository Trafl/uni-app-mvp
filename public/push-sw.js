// Service worker só de notificações (F9.5, F18.1), registrado com escopo
// '/push/' para não conflitar com o sw.js do PWA (escopo '/'). O aviso chega das
// funções notify-* com título, corpo, assunto e destino (ver AvisoPush em
// supabase/functions/_shared/textosPush.ts).
self.addEventListener('push', (evento) => {
  let aviso = {};
  try {
    aviso = evento.data?.json() ?? {};
  } catch {
    // Sem conteúdo legível: vale o texto geral abaixo.
  }
  const assunto = aviso.assunto || 'chat';
  evento.waitUntil(
    // title e body são da função antiga, enquanto a nova não for publicada.
    self.registration.showNotification(aviso.titulo || aviso.title || 'UniPolaris', {
      body: aviso.corpo || aviso.body || 'Você tem um aviso novo',
      icon: '/icon-192.png',
      // F16.3: o Android pinta o badge de uma cor só; por isso a silhueta.
      badge: '/badge-96.png',
      // O aviso novo do mesmo assunto toma o lugar do anterior, e toca de novo.
      tag: assunto,
      renotify: true,
      data: { destino: aviso.destino || 'chat' },
    }),
  );
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = evento.notification.data?.destino || 'chat';
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (janelas) => {
      const janela = janelas.find((aberta) => 'focus' in aberta);
      if (!janela) return self.clients.openWindow(`/?abrir=${encodeURIComponent(destino)}`);
      // O app aberto troca de aba sozinho (src/features/notificacoes/destino.ts).
      janela.postMessage({ tipo: 'abrir-destino', destino });
      return janela.focus();
    }),
  );
});
