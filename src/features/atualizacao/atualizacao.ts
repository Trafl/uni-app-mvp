import { acompanharEdicao, haEdicaoAberta } from './edicao';

// O app se atualiza sozinho (F21.5). A versão nova baixa em segundo plano e fica
// esperando; sem isto, ela só entrava com o app fechado por completo, o que no celular
// quase não acontece. Aqui ela entra ao abrir o app ou quando ele sai da tela, nunca
// por cima de um texto que ainda não foi salvo: nesse caso, aparece o aviso.

export type SituacaoVersao = 'em-dia' | 'procurando' | 'nova' | 'falhou';
export type EstadoVersao = { situacao: SituacaoVersao; avisar: boolean };

const INTERVALO_PROCURA_MS = 60 * 60 * 1000;
// Ao abrir: até aqui, sem toque na tela, recarregar não atrapalha ninguém.
const JANELA_ABERTURA_MS = 15_000;
// Fora da tela por menos que isto pode ser só uma olhada em outro app, ou um
// salvamento ainda a caminho.
const ESPERA_FORA_DA_TELA_MS = 3_000;
const ESPERA_TROCA_MS = 10_000;

const ENTRADA_LOGIN = /[?#&](code|access_token|error)=/;

// O App tira `?abrir=` do endereço ao ler: a recarga da abertura precisa dele de volta.
const enderecoInicial = typeof window === 'undefined' ? '' : window.location.href;

let estado: EstadoVersao = { situacao: 'em-dia', avisar: false };
const ouvintes = new Set<() => void>();
let registro: ServiceWorkerRegistration | null = null;
let abrindo = true;
let aplicando = false;

function mudarEstado(novo: Partial<EstadoVersao>) {
  estado = { ...estado, ...novo };
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function lerEstadoVersao(): EstadoVersao {
  return estado;
}

export function ouvirEstadoVersao(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

export function esconderAvisoVersao() {
  mudarEstado({ avisar: false });
}

/** Troca para a versão que está esperando e recarrega. */
export function aplicarVersaoNova() {
  if (aplicando) return;
  aplicando = true;
  if (abrindo && window.location.href !== enderecoInicial) {
    window.history.replaceState(window.history.state, '', enderecoInicial);
  }
  // Outra aba já trocou: falta só esta recarregar.
  if (!registro?.waiting) {
    window.location.reload();
    return;
  }
  registro.waiting.postMessage({ tipo: 'assumir' });
  window.setTimeout(() => { aplicando = false; }, ESPERA_TROCA_MS);
}

function aplicarSePuder() {
  if (estado.situacao !== 'nova') return;
  if (haEdicaoAberta()) mudarEstado({ avisar: true });
  else aplicarVersaoNova();
}

function chegouVersaoNova() {
  mudarEstado({ situacao: 'nova' });
  if (abrindo || document.visibilityState === 'hidden') aplicarSePuder();
  else if (haEdicaoAberta()) mudarEstado({ avisar: true });
}

function acompanharInstalacao(worker: ServiceWorker | null) {
  worker?.addEventListener('statechange', () => {
    // Sem controlador é a primeira instalação, e não uma versão nova.
    if (worker.state === 'installed' && navigator.serviceWorker.controller) chegouVersaoNova();
    // O download não terminou: dá para procurar de novo.
    if (worker.state === 'redundant' && estado.situacao === 'procurando') mudarEstado({ situacao: 'falhou' });
  });
}

/** Pergunta ao servidor se há versão nova. O botão mostra o andamento; a procura automática, não. */
export async function procurarVersaoNova(mostrar = false): Promise<void> {
  if (estado.situacao === 'nova') return;
  if (mostrar) mudarEstado({ situacao: 'procurando' });
  try {
    if (!registro) throw new Error('Sem service worker.');
    await registro.update();
    // Com download em andamento, quem responde é acompanharInstalacao.
    if (mostrar && !registro.installing && !registro.waiting) mudarEstado({ situacao: 'em-dia' });
  } catch {
    if (mostrar) mudarEstado({ situacao: 'falhou' });
  }
}

export function iniciarAtualizacao(): void {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  acompanharEdicao();

  // Na volta do login, o endereço traz o código de entrada: recarregar o perderia.
  if (ENTRADA_LOGIN.test(enderecoInicial)) abrindo = false;
  const fimDaAbertura = () => { abrindo = false; };
  window.setTimeout(fimDaAbertura, JANELA_ABERTURA_MS);
  window.addEventListener('pointerdown', fimDaAbertura, { once: true, capture: true });
  window.addEventListener('keydown', fimDaAbertura, { once: true, capture: true });

  let tinhaControlador = sw.controller !== null;
  sw.addEventListener('controllerchange', () => {
    if (!tinhaControlador) {
      tinhaControlador = true;
      return;
    }
    if (aplicando) window.location.reload();
    // Trocada por outra aba: esta segue a mesma regra.
    else chegouVersaoNova();
  });

  let saiuEm = 0;
  let espera = 0;
  document.addEventListener('visibilitychange', () => {
    window.clearTimeout(espera);
    if (document.visibilityState === 'hidden') {
      saiuEm = Date.now();
      espera = window.setTimeout(aplicarSePuder, ESPERA_FORA_DA_TELA_MS);
      return;
    }
    // O celular pode ter parado o app antes de a espera acabar.
    if (saiuEm && Date.now() - saiuEm >= ESPERA_FORA_DA_TELA_MS) aplicarSePuder();
    void procurarVersaoNova();
  });
  window.setInterval(() => void procurarVersaoNova(), INTERVALO_PROCURA_MS);

  const registrar = () => {
    sw.register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((novo) => {
        registro = novo;
        novo.addEventListener('updatefound', () => acompanharInstalacao(novo.installing));
        if (novo.waiting && sw.controller) chegouVersaoNova();
        else acompanharInstalacao(novo.installing);
      })
      .catch(() => {
        // Sem service worker, o app funciona, só não abre sem rede.
      });
  };
  if (document.readyState === 'complete') registrar();
  else window.addEventListener('load', registrar, { once: true });
}
