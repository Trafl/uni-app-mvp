import { buscarAparelhos, enviarAviso, respostaJson, servirEnvio } from '../_shared/push.ts';
import { avisoDeChat } from '../_shared/textosPush.ts';

// F9.5 — push do chat: o app chama depois de enviar a mensagem. O popup diz de
// quem é (F18.3), nunca o texto, que não passa pelo servidor. O nome sai da conta
// de quem chamou: ninguém avisa em nome de outro.

servirEnvio(async (_req, { email, clienteAdmin }) => {
  const [autor, aparelhos] = await Promise.all([
    clienteAdmin.rpc('autor_do_chat', { p_email: email }),
    buscarAparelhos(clienteAdmin, 'chat', { remetente: email }),
  ]);
  if (autor.error || !aparelhos) return respostaJson({ erro: 'Falha ao buscar inscrições.' }, 500);
  // Conta fora de usuarios_autorizados.
  if (!autor.data?.[0]) return respostaJson({ erro: 'Não autorizado.' }, 403);

  const { enviadas } = await enviarAviso(clienteAdmin, aparelhos, avisoDeChat(autor.data[0]));
  return respostaJson({ enviadas }, 200);
});
