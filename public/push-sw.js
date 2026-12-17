// F9.5 — service worker só de push, registrado com escopo '/push/' para
// não conflitar com o sw.js do PWA (escopo '/'). Recebe o push da Edge
// Function notify-chat e mostra a notificação; o clique foca/abre o app.
self.addEventListener('push', (evento) => {
  let corpo = '';
  try {
    corpo = evento.data ? evento.data.text() : '';
  } catch {
    corpo = '';
  }
  evento.waitUntil(
    self.registration.showNotification('Campanha RPG', {
      body: corpo || 'Nova mensagem no chat',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
    }),
  );
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(
      (janelas) => {
        for (const janela of janelas) {
          if ('focus' in janela) return janela.focus();
        }
        return self.clients.openWindow('/');
      },
    ),
  );
});
