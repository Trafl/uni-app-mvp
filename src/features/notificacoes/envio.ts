import { supabase } from '../../shared/supabase';

// Pedidos às funções de envio, uma por assunto (F18.1).

/**
 * Depois de enviar uma mensagem no chat. É melhor esforço: falha aqui não pode
 * quebrar o envio. A função descobre quem enviou pelo login.
 */
export async function avisarMensagemNoChat(): Promise<void> {
  try {
    await supabase.functions.invoke('notify-chat', { body: {} });
  } catch {
    // A mensagem já foi; só o popup se perde.
  }
}

/**
 * Depois de ligar um familiar a um PC, ou de passar o vínculo para ele (F17.10). Melhor
 * esforço, como no chat: o vínculo já vale. O servidor lê do banco os nomes e quem recebe.
 */
export async function avisarFamiliar(familiarId: string): Promise<void> {
  try {
    await supabase.functions.invoke('notify-familiar', { body: { familiar_id: familiarId } });
  } catch {
    // O jogador vê o familiar na ficha; só o popup se perde.
  }
}

/** A explicação que a função mandou, ou nulo se nem chegou nela. */
async function lerErroDaFuncao(erro: unknown): Promise<string | null> {
  const contexto = (erro as { context?: unknown }).context;
  if (!(contexto instanceof Response)) return null;
  const corpo: unknown = await contexto.json().catch(() => null);
  const mensagem = (corpo as { erro?: unknown } | null)?.erro;
  return typeof mensagem === 'string' ? mensagem : null;
}

/**
 * Avisa os jogadores da sessão, ou da mudança de data. Vai junto o que o mestre
 * leu na confirmação: se o guia mudou em outro aparelho, o servidor recusa.
 */
export async function avisarSessao(
  guia: { id: string; titulo: string; data: string; hora: string },
  mudanca: boolean,
): Promise<void> {
  const { error } = await supabase.functions.invoke('notify-sessao', {
    body: { guia_id: guia.id, titulo: guia.titulo, data: guia.data, hora: guia.hora, mudanca },
  });
  if (!error) return;
  throw new Error(
    (await lerErroDaFuncao(error)) ??
      'Não foi possível avisar os jogadores. Confira a conexão e tente de novo.',
  );
}
