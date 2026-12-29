import { buscarAparelhos, enviarAviso, respostaJson, servirAgendador } from '../_shared/push.ts';
import { avisoDeLembrete, validadeDoLembrete } from '../_shared/textosPush.ts';

// F18.2 — lembrete antes da sessão. Quem chama é o agendador do banco
// (disparar_lembretes), sem pessoa logada: por isso verify_jwt fica desligado, e
// quem confere a chave é o banco, em reservar_lembretes. Só saem o título, a data e
// a hora: o conteúdo do guia nem é lido aqui.

type Lembrete = { id: string; titulo: string; data: string; hora: string; lembrete_em: string };

servirAgendador('x-chave-lembrete', async (chave, clienteAdmin) => {
  const { data, error } = await clienteAdmin.rpc('reservar_lembretes', { p_chave: chave });
  if (error?.code === '42501') return respostaJson({ erro: 'Não autorizado.' }, 401);
  if (error) return respostaJson({ erro: 'Não foi possível buscar os lembretes.' }, 500);
  const lembretes = (data ?? []) as Lembrete[];
  if (lembretes.length === 0) return respostaJson({ lembretes: 0, enviadas: 0, devolvidos: 0 }, 200);

  const aparelhos = await buscarAparelhos(clienteAdmin, 'lembrete');
  let enviadas = 0;
  let devolvidos = 0;
  for (const lembrete of lembretes) {
    const agora = new Date();
    const resultado = aparelhos && (await enviarAviso(
      clienteAdmin,
      aparelhos,
      avisoDeLembrete(lembrete, agora),
      validadeDoLembrete(lembrete, agora),
    ));
    enviadas += resultado?.enviadas ?? 0;
    // Tenta de novo na próxima rodada só se ninguém recebeu: com um aparelho
    // avisado, repetir mandaria em dobro para ele.
    if (!resultado || (resultado.enviadas === 0 && resultado.falhas > 0)) {
      devolvidos += 1;
      await clienteAdmin.rpc('devolver_lembrete', {
        p_guia: lembrete.id,
        p_reservado_em: lembrete.lembrete_em,
      });
    }
  }
  return respostaJson({ lembretes: lembretes.length, enviadas, devolvidos }, devolvidos ? 502 : 200);
});
