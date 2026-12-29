import { supabase } from '../../shared/supabase';

// Inscrição Web Push deste aparelho (F9.4 a F9.6; saiu do chat na F18.1). Fica em
// `inscricoes_push` (RLS: cada um gerencia a própria). Quem envia são as funções
// notify-* do servidor, uma por assunto.
//
// O service worker é dedicado (public/push-sw.js, escopo '/push/') para não
// conflitar com o sw.js do PWA.

const ESCOPO_PUSH = '/push/';
const SW_PUSH = '/push-sw.js';
const CHAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLICA as string | undefined;

export type EstadoAparelho =
  | 'desligado'
  | 'ligado'
  /** A pessoa negou a permissão: só ela libera, fora do app. */
  | 'bloqueado'
  /** iPhone ou iPad com o app aberto no navegador, sem instalar. */
  | 'iphone'
  | 'sem-suporte'
  /** O app foi publicado sem a chave pública (F9.4). */
  | 'sem-configuracao';

/** O iPad se apresenta como Mac; o toque é que o entrega. */
export function ehAparelhoApple(agente: string, pontosDeToque: number): boolean {
  return /iPhone|iPad|iPod/.test(agente) || (/Macintosh/.test(agente) && pontosDeToque > 1);
}

function impedimento(): EstadoAparelho | null {
  const instalado =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true);
  if (!instalado && ehAparelhoApple(navigator.userAgent, navigator.maxTouchPoints)) return 'iphone';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    return 'sem-suporte';
  }
  if (!CHAVE_PUBLICA) return 'sem-configuracao';
  return Notification.permission === 'denied' ? 'bloqueado' : null;
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const base64Preenchido = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binario = atob(base64Preenchido.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function gerenciadorPush(): Promise<PushManager> {
  const registro = await navigator.serviceWorker.register(SW_PUSH, { scope: ESCOPO_PUSH });
  return registro.pushManager;
}

/** A inscrição é desta conta? Em aparelho dividido, pode ser de quem entrou antes. */
async function inscricaoEhMinha(email: string, endpoint: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('inscricoes_push')
    .select('id')
    .eq('usuario_email', email)
    .eq('endpoint', endpoint)
    .maybeSingle();
  // Sem rede não dá para saber; vale o que o aparelho diz.
  return error ? true : data !== null;
}

export async function estadoAparelho(email: string): Promise<EstadoAparelho> {
  const impedido = impedimento();
  if (impedido) return impedido;
  const inscricao = await (await gerenciadorPush()).getSubscription();
  return inscricao && (await inscricaoEhMinha(email, inscricao.endpoint)) ? 'ligado' : 'desligado';
}

export async function ligarAparelho(email: string): Promise<EstadoAparelho> {
  const impedido = impedimento();
  if (impedido) return impedido;
  // Antes de qualquer espera: o Safari só pergunta logo depois do toque.
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') return permissao === 'denied' ? 'bloqueado' : 'desligado';

  const push = await gerenciadorPush();
  let inscricao = await push.getSubscription();
  if (inscricao && !(await inscricaoEhMinha(email, inscricao.endpoint))) {
    await inscricao.unsubscribe();
    inscricao = null;
  }
  inscricao ??= await push.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(CHAVE_PUBLICA!) as BufferSource,
  });

  // toJSON() já devolve endpoint e chaves em base64url, o formato do web-push.
  const { endpoint, keys } = inscricao.toJSON();
  if (!endpoint || !keys?.p256dh || !keys.auth) throw new Error('Inscrição push incompleta.');
  const { error } = await supabase.from('inscricoes_push').upsert(
    { usuario_email: email, endpoint, chave_p256dh: keys.p256dh, chave_auth: keys.auth },
    { onConflict: 'endpoint' },
  );
  if (error) throw error;
  return 'ligado';
}

export async function desligarAparelho(): Promise<EstadoAparelho> {
  const inscricao = await (await gerenciadorPush()).getSubscription();
  if (inscricao) {
    // Se a rede falhar aqui, o cancelamento abaixo já basta: a função de envio
    // apaga a inscrição vencida na próxima vez.
    await supabase.from('inscricoes_push').delete().eq('endpoint', inscricao.endpoint);
    await inscricao.unsubscribe();
  }
  return 'desligado';
}

/**
 * Ao abrir o app: quem já recebe notificações pega o push-sw.js novo, que lê o
 * formato de aviso das funções publicadas.
 */
export async function atualizarServicoPush(): Promise<void> {
  try {
    const registro = await navigator.serviceWorker?.getRegistration(ESCOPO_PUSH);
    if (registro?.scope.endsWith(ESCOPO_PUSH)) await registro.update();
  } catch {
    // Sem rede: o navegador tenta de novo sozinho.
  }
}
