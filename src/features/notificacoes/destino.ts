// O toque numa notificação abre a aba certa (F18.1). Com o app fechado, o service
// worker abre `/?abrir=<aba>`; com o app aberto, manda uma mensagem para a página.

const DESTINOS = ['chat', 'ficha', 'familiares'] as const;
export type DestinoNotificacao = (typeof DESTINOS)[number];

const PARAMETRO = 'abrir';

export function lerDestino(bruto: unknown): DestinoNotificacao | null {
  return DESTINOS.find((destino) => destino === bruto) ?? null;
}

/** A aba do menu. Familiares é uma sub-aba da Ficha (F17.10). */
export function abaDoDestino(destino: DestinoNotificacao): 'chat' | 'ficha' {
  return destino === 'familiares' ? 'ficha' : destino;
}

/** A aba pedida no endereço, uma vez só: o endereço volta ao normal. */
export function consumirDestinoDoEndereco(): DestinoNotificacao | null {
  const endereco = new URL(window.location.href);
  if (!endereco.searchParams.has(PARAMETRO)) return null;
  const destino = lerDestino(endereco.searchParams.get(PARAMETRO));
  endereco.searchParams.delete(PARAMETRO);
  window.history.replaceState(window.history.state, '', endereco);
  return destino;
}

/** Toque com o app já aberto. Devolve como parar de ouvir. */
export function ouvirToqueNaNotificacao(aoTocar: (destino: DestinoNotificacao) => void): () => void {
  if (!('serviceWorker' in navigator)) return () => {};
  const ouvir = (evento: MessageEvent) => {
    if (evento.data?.tipo !== 'abrir-destino') return;
    const destino = lerDestino(evento.data.destino);
    if (destino) aoTocar(destino);
  };
  navigator.serviceWorker.addEventListener('message', ouvir);
  return () => navigator.serviceWorker.removeEventListener('message', ouvir);
}
