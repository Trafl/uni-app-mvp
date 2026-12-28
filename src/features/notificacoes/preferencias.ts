import { supabase } from '../../shared/supabase';
import type { Papel } from '../auth/papel';

// Uma chave por assunto (F18.1), em preferencias_usuario. Valem para todos os
// aparelhos da pessoa, e quem respeita é o servidor (destinatarios_push).
// Assunto novo: coluna nova, caso em destinatarios_push e uma linha aqui.

export type Preferencias = {
  notificacoes_sessao: boolean;
  notificacoes_lembrete: boolean;
  notificacoes_familiar: boolean;
  notificacoes_chat: boolean;
};

export const PREFERENCIAS_PADRAO: Preferencias = {
  notificacoes_sessao: true,
  notificacoes_lembrete: true,
  notificacoes_familiar: true,
  notificacoes_chat: true,
};

type Assunto = { coluna: keyof Preferencias; nome: string; ajuda: string };

const SESSAO: Assunto = {
  coluna: 'notificacoes_sessao',
  nome: 'Sessão marcada',
  ajuda: 'Quando o mestre marca uma sessão ou muda a data.',
};
const LEMBRETE: Assunto = {
  coluna: 'notificacoes_lembrete',
  nome: 'Lembrete da sessão',
  ajuda: 'Antes da sessão, no tempo que o mestre escolher.',
};
const FAMILIAR: Assunto = {
  coluna: 'notificacoes_familiar',
  nome: 'Novo familiar',
  ajuda: 'Quando o mestre liga um familiar ao seu personagem.',
};
const CHAT: Assunto = {
  coluna: 'notificacoes_chat',
  nome: 'Chat',
  ajuda: 'Mensagem nova no chat da mesa, com o app fechado.',
};

/** Os avisos de sessão e de familiar vão só para os jogadores. */
export function assuntosDoPapel(papel: Papel): Assunto[] {
  return papel === 'mestre' ? [CHAT] : [SESSAO, LEMBRETE, FAMILIAR, CHAT];
}

export async function buscarPreferencias(email: string): Promise<Preferencias> {
  const { data, error } = await supabase
    .from('preferencias_usuario')
    .select('notificacoes_sessao, notificacoes_lembrete, notificacoes_familiar, notificacoes_chat')
    .eq('email', email)
    .maybeSingle();
  if (error) throw error;
  return data ?? PREFERENCIAS_PADRAO;
}

/** Só a coluna do assunto vai no envio: as outras preferências ficam como estão. */
export async function salvarPreferencia(
  email: string,
  coluna: keyof Preferencias,
  ligada: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('preferencias_usuario')
    .upsert({ email, [coluna]: ligada }, { onConflict: 'email' });
  if (error) throw error;
}
