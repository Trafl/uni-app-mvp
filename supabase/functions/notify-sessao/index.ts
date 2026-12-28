import { buscarAparelhos, enviarAviso, respostaJson, servirEnvio } from '../_shared/push.ts';
import { avisoDeSessao } from '../_shared/textosPush.ts';

// F18.1 — aviso de sessão marcada, ou de mudança de data. O mestre chama pelo
// Guia. Só saem o título, a data e a hora: o conteúdo do guia nem é lido aqui.

servirEnvio(async (req, { clienteUsuario, clienteAdmin }) => {
  const corpo = await req.json().catch(() => null);
  if (typeof corpo?.guia_id !== 'string') return respostaJson({ erro: 'Pedido inválido.' }, 400);
  const mudanca = corpo.mudanca === true;

  // Antes de marcar como avisada: se isto falhar, o mestre pode tentar de novo.
  const aparelhos = await buscarAparelhos(clienteAdmin, 'sessao');
  if (!aparelhos) return respostaJson({ erro: 'Não foi possível buscar os aparelhos dos jogadores.' }, 500);

  // Com o token de quem chamou: é o banco que confere se é o mestre, se a sessão
  // está no futuro e se já não foi avisada.
  const { data, error } = await clienteUsuario.rpc('registrar_aviso_sessao', {
    p_guia: corpo.guia_id,
    p_mudanca: mudanca,
    p_titulo: corpo.titulo ?? null,
    p_data: corpo.data ?? null,
    p_hora: corpo.hora ?? null,
  });
  if (error || !data?.[0]) {
    // P0001: recusa escrita por nós, com a explicação para o mestre.
    const recusa = error?.code === 'P0001';
    return respostaJson(
      { erro: recusa ? error.message : 'Não foi possível registrar o aviso.' },
      recusa ? 409 : 500,
    );
  }

  const { enviadas } = await enviarAviso(clienteAdmin, aparelhos, avisoDeSessao(data[0], mudanca));
  return respostaJson({ enviadas }, 200);
});
