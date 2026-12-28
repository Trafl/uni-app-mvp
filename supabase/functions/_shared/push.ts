import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.52.0';
import webpush from 'npm:web-push@3.6.7';
import { chavePublica, chaveSecreta } from './chaves.ts';
import type { AssuntoPush, AvisoPush } from './textosPush.ts';

// O que as funções de envio têm em comum (F18.1): quem chamou, quem recebe e o
// envio. Cada assunto tem a sua função: notify-chat, notify-sessao, notify-lembrete e
// notify-familiar.

const CABECALHOS_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const CHAVE_PUBLICA = chavePublica((nome) => Deno.env.get(nome));
const CHAVE_SECRETA = chaveSecreta((nome) => Deno.env.get(nome));
const VAPID_PUBLICA = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVADA = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@localhost';

export function respostaJson(corpo: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CABECALHOS_CORS, 'Content-Type': 'application/json' },
  });
}

export type Chamada = {
  /** E-mail de quem chamou, tirado do token, e não do corpo do pedido. */
  email: string;
  /** Age com as permissões de quem chamou. */
  clienteUsuario: SupabaseClient;
  /** Passa por cima do RLS: lê os aparelhos de todos. Nunca devolva ao app o que vier daqui. */
  clienteAdmin: SupabaseClient;
};

/** Nulo quando o envio está pronto; senão, a resposta de erro. */
function prepararEnvio(): Response | null {
  if (!VAPID_PUBLICA || !VAPID_PRIVADA) {
    return respostaJson({ erro: 'As notificações ainda não foram configuradas no servidor.' }, 500);
  }
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLICA, VAPID_PRIVADA);
  return null;
}

/** Trata CORS, método, login e configuração antes de chamar a função do assunto. */
export function servirEnvio(tratar: (req: Request, chamada: Chamada) => Promise<Response>): void {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CABECALHOS_CORS });
    if (req.method !== 'POST') return respostaJson({ erro: 'Método não permitido.' }, 405);

    const autorizacao = req.headers.get('Authorization') ?? '';
    if (!autorizacao) return respostaJson({ erro: 'Não autorizado.' }, 401);
    const clienteUsuario = createClient(SUPABASE_URL, CHAVE_PUBLICA, {
      global: { headers: { Authorization: autorizacao } },
    });
    const { data, error } = await clienteUsuario.auth.getUser();
    const email = data.user?.email?.toLowerCase();
    if (error || !email) return respostaJson({ erro: 'Não autorizado.' }, 401);

    return (
      prepararEnvio() ??
      tratar(req, { email, clienteUsuario, clienteAdmin: createClient(SUPABASE_URL, CHAVE_SECRETA) })
    );
  });
}

/**
 * Para o agendador do banco (F18.2), que não tem pessoa logada. A função que trata o
 * pedido precisa conferir a chave antes de qualquer outra coisa.
 */
export function servirAgendador(
  cabecalho: string,
  tratar: (chave: string, clienteAdmin: SupabaseClient) => Promise<Response>,
): void {
  Deno.serve(async (req) => {
    if (req.method !== 'POST') return respostaJson({ erro: 'Método não permitido.' }, 405);
    const chave = req.headers.get(cabecalho);
    if (!chave) return respostaJson({ erro: 'Não autorizado.' }, 401);
    return prepararEnvio() ?? tratar(chave, createClient(SUPABASE_URL, CHAVE_SECRETA));
  });
}

type Aparelho = { id: string; endpoint: string; chave_p256dh: string; chave_auth: string };

/** Os aparelhos de quem deixou o assunto ligado em Sistema > Notificações. Nulo: falhou. */
export async function buscarAparelhos(
  clienteAdmin: SupabaseClient,
  assunto: AssuntoPush,
  /** `remetente` não recebe; `familiar` é de quem o aviso fala: só o dono do PC dele recebe. */
  { remetente = null, familiar }: { remetente?: string | null; familiar?: string } = {},
): Promise<Aparelho[] | null> {
  const { data, error } = await clienteAdmin.rpc('destinatarios_push', {
    p_assunto: assunto,
    p_remetente: remetente,
    ...(familiar === undefined ? {} : { p_familiar: familiar }),
  });
  return error ? null : (data ?? []);
}

/** Um serviço de push que não responde não pode prender os outros aparelhos. */
const ESPERA_MS = 15_000;

/**
 * Envia a todos ao mesmo tempo e apaga as inscrições vencidas. `falhas` não conta as
 * vencidas. `validade`: segundos que o aviso espera por um aparelho desligado.
 */
export async function enviarAviso(
  clienteAdmin: SupabaseClient,
  aparelhos: Aparelho[],
  aviso: AvisoPush,
  validade?: number,
): Promise<{ enviadas: number; falhas: number }> {
  const conteudo = JSON.stringify(aviso);
  const expiradas: string[] = [];
  const resultados = await Promise.all(
    aparelhos.map(async (aparelho) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: aparelho.endpoint,
            keys: { p256dh: aparelho.chave_p256dh, auth: aparelho.chave_auth },
          },
          conteudo,
          { timeout: ESPERA_MS, ...(validade === undefined ? {} : { TTL: validade }) },
        );
        return true;
      } catch (erro) {
        const status = (erro as { statusCode?: number }).statusCode;
        // 404/410: a inscrição venceu; sai para não tentar de novo.
        if (status === 404 || status === 410) expiradas.push(aparelho.id);
        return false;
      }
    }),
  );
  if (expiradas.length > 0) {
    await clienteAdmin.from('inscricoes_push').delete().in('id', expiradas);
  }
  const enviadas = resultados.filter(Boolean).length;
  return { enviadas, falhas: resultados.length - enviadas - expiradas.length };
}
