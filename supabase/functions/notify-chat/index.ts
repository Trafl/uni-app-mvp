import { createClient } from 'npm:@supabase/supabase-js@2.52.0';
import webpush from 'npm:web-push@3.6.7';

// F9.5 — push do chat: chamada pelo cliente depois de enviar mensagem.
// Identifica o remetente pelo JWT (não aceita "de" no corpo, então
// ninguém notifica em nome de outro), busca as inscricoes_push de todos
// os outros usuários e envia "Nova mensagem no chat" — sem o conteúdo.
// F9.6 — quem não tem inscrição (desligou o toggle) simplesmente não
// recebe; a preferência é a própria presença da linha.

const CABECALHOS_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const VAPID_PUBLICA = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVADA = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@localhost';

function respostaJson(corpo: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CABECALHOS_CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CABECALHOS_CORS });
  }
  if (req.method !== 'POST') {
    return respostaJson({ erro: 'Método não permitido.' }, 405);
  }

  const autorizacao = req.headers.get('Authorization') ?? '';
  if (!autorizacao) return respostaJson({ erro: 'Não autorizado.' }, 401);

  // Quem chama define quem enviou — o e-mail vem do JWT, não do corpo.
  const clienteUsuario = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: autorizacao } },
  });
  const { data: usuario, error: erroAuth } = await clienteUsuario.auth.getUser();
  const remetente = usuario.user?.email?.toLowerCase();
  if (erroAuth || !remetente) {
    return respostaJson({ erro: 'Não autorizado.' }, 401);
  }

  if (!VAPID_PUBLICA || !VAPID_PRIVADA) {
    return respostaJson({ erro: 'Push não configurado no servidor.' }, 500);
  }

  // service_role lê as inscrições de todos — a policy push_proprio só
  // deixaria cada um ver a própria.
  const clienteAdmin = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: inscricoes, error: erroConsulta } = await clienteAdmin
    .from('inscricoes_push')
    .select('id, endpoint, chave_p256dh, chave_auth, usuario_email')
    .neq('usuario_email', remetente);
  if (erroConsulta) {
    return respostaJson({ erro: 'Falha ao buscar inscrições.' }, 500);
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLICA, VAPID_PRIVADA);

  const payload = JSON.stringify({
    title: 'Campanha RPG',
    body: 'Nova mensagem no chat',
  });

  let enviadas = 0;
  const expiradas: string[] = [];
  for (const inscricao of inscricoes ?? []) {
    try {
      await webpush.sendNotification(
        {
          endpoint: inscricao.endpoint,
          keys: {
            p256dh: inscricao.chave_p256dh,
            auth: inscricao.chave_auth,
          },
        },
        payload,
      );
      enviadas += 1;
    } catch (erro) {
      const status = (erro as { statusCode?: number }).statusCode;
      // 404/410: endpoint expirou — remove para não tentar de novo.
      if (status === 404 || status === 410) {
        expiradas.push(inscricao.id);
      }
    }
  }
  if (expiradas.length > 0) {
    await clienteAdmin.from('inscricoes_push').delete().in('id', expiradas);
  }

  return respostaJson({ enviadas }, 200);
});
