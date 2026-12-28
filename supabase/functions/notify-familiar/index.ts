import { buscarAparelhos, enviarAviso, respostaJson, servirEnvio } from '../_shared/push.ts';
import { avisoDeFamiliar } from '../_shared/textosPush.ts';

// F17.10 — aviso ao dono do PC a quem o mestre acabou de ligar um familiar. O pedido
// traz só o familiar: quem recebe e os nomes saem do vínculo que está no banco.

servirEnvio(async (req, { clienteUsuario, clienteAdmin }) => {
  const corpo = await req.json().catch(() => null);
  if (typeof corpo?.familiar_id !== 'string') return respostaJson({ erro: 'Pedido inválido.' }, 400);

  // Com o token de quem chamou: é o banco que confere se é o mestre.
  const { data, error } = await clienteUsuario.rpc('aviso_de_familiar', { p_familiar: corpo.familiar_id });
  if (error) {
    // P0001: recusa escrita por nós.
    const recusa = error.code === 'P0001';
    return respostaJson(
      { erro: recusa ? error.message : 'Não foi possível ler o vínculo.' },
      recusa ? 403 : 500,
    );
  }
  const vinculo = data?.[0];
  if (!vinculo) return respostaJson({ enviadas: 0 }, 200);

  const aparelhos = await buscarAparelhos(clienteAdmin, 'familiar', { familiar: corpo.familiar_id });
  if (!aparelhos) return respostaJson({ erro: 'Não foi possível buscar os aparelhos do jogador.' }, 500);

  const { enviadas } = await enviarAviso(clienteAdmin, aparelhos, avisoDeFamiliar(vinculo));
  return respostaJson({ enviadas }, 200);
});
