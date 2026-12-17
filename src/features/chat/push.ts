import { supabase } from '../../shared/supabase';

// F9.4/F9.5/F9.6 — inscrição Web Push por aparelho. A inscrição fica em
// `inscricoes_push` (RLS: cada um gerencia a própria); a Edge Function
// notify-chat envia "Nova mensagem no chat" para todos menos quem enviou.
// Desligar o toggle remove a inscrição — quem desliga não recebe push.
//
// O service worker é dedicado (public/push-sw.js, escopo '/push/') para
// não conflitar com o sw.js do PWA.

const ESCOPO_PUSH = '/push/';
const SW_PUSH = '/push-sw.js';
const CHAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLICA as
  | string
  | undefined;

export function pushDisponivel(): boolean {
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    Boolean(CHAVE_PUBLICA)
  );
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const base64Preenchido = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binario = atob(base64Preenchido.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function registroPush(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(SW_PUSH, { scope: ESCOPO_PUSH });
}

export type EstadoPush = 'ativo' | 'inativo' | 'sem_permissao';

export async function estadoPush(): Promise<EstadoPush> {
  if (!pushDisponivel()) return 'inativo';
  const registro = await registroPush();
  const inscricao = await registro.pushManager.getSubscription();
  if (inscricao) return 'ativo';
  return Notification.permission === 'denied' ? 'sem_permissao' : 'inativo';
}

// Liga/desliga as notificações deste aparelho. Devolve o novo estado.
export async function alternarPush(
  email: string,
  ativar: boolean,
): Promise<EstadoPush> {
  if (!pushDisponivel()) return 'inativo';
  const registro = await registroPush();

  if (!ativar) {
    const inscricao = await registro.pushManager.getSubscription();
    if (inscricao) {
      await supabase
        .from('inscricoes_push')
        .delete()
        .eq('endpoint', inscricao.endpoint);
      await inscricao.unsubscribe();
    }
    return 'inativo';
  }

  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') {
    return permissao === 'denied' ? 'sem_permissao' : 'inativo';
  }

  let inscricao = await registro.pushManager.getSubscription();
  if (!inscricao) {
    inscricao = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(CHAVE_PUBLICA!) as BufferSource,
    });
  }

  // toJSON() já devolve endpoint e chaves em base64url — o formato que
  // o web-push espera do outro lado.
  const dados = inscricao.toJSON();
  if (!dados.endpoint || !dados.keys?.p256dh || !dados.keys?.auth) {
    throw new Error('Inscrição push incompleta.');
  }

  const { error } = await supabase.from('inscricoes_push').upsert(
    {
      usuario_email: email,
      endpoint: dados.endpoint,
      chave_p256dh: dados.keys.p256dh,
      chave_auth: dados.keys.auth,
    },
    { onConflict: 'endpoint' },
  );
  if (error) throw error;
  return 'ativo';
}

// Avisa a Edge Function depois de enviar mensagem no chat. É
// fire-and-forget: a função identifica o remetente pelo JWT e não
// notifica quem enviou. Quem recebe com o app aberto também é
// notificado — o push não tem como saber quem está olhando a tela.
export async function notificarNovaMensagemChat(): Promise<void> {
  try {
    await supabase.functions.invoke('notify-chat', { body: {} });
  } catch {
    // Push é melhor-esforço: falha aqui não pode quebrar o envio.
  }
}
