import { supabase } from '../../shared/supabase';
import type { Papel } from '../auth/papel';
import { AUTOR_MESTRE, NOME_MESTRE, type AutorChat } from './chat';

// Quem é a pessoa deste aparelho no chat (F18.3): o personagem dela, ou
// "Mestre". O e-mail só serve para achar os próprios PCs, e não vai na mensagem.

export type IdentidadeChat = {
  /** Nulo: o jogador ainda não criou nenhum personagem. */
  eu: AutorChat | null;
  /** Todos os autores que são esta pessoa: os PCs dela, vivos e mortos. */
  meus: ReadonlySet<string>;
};

type PcProprio = { id: string; nome: string; ativo: boolean };

/** Fala com o PC vivo; sem ele, com o último personagem. Espera do mais novo ao mais antigo. */
export function identidadeDoJogador(pcs: PcProprio[]): IdentidadeChat {
  const atual = pcs.find((pc) => pc.ativo) ?? pcs[0];
  return {
    eu: atual ? { autor: atual.id, nome: atual.nome, morto: !atual.ativo } : null,
    meus: new Set(pcs.map((pc) => pc.id)),
  };
}

async function buscar(email: string, papel: Papel): Promise<IdentidadeChat> {
  if (papel === 'mestre') {
    return {
      eu: { autor: AUTOR_MESTRE, nome: NOME_MESTRE, morto: false },
      meus: new Set([AUTOR_MESTRE]),
    };
  }
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome, ativo')
    .eq('tipo', 'PC')
    .eq('dono_email', email.toLowerCase())
    .order('criado_em', { ascending: false });
  if (error) throw error;
  return identidadeDoJogador(data ?? []);
}

let guardada: { email: string; papel: Papel; identidade: Promise<IdentidadeChat> } | null = null;

/** `recarregar`: ao abrir o Chat, porque o PC pode ter mudado de nome, morrido ou nascido. */
export function buscarIdentidadeChat(
  email: string,
  papel: Papel,
  recarregar = false,
): Promise<IdentidadeChat> {
  if (recarregar || guardada?.email !== email || guardada.papel !== papel) {
    const identidade = buscar(email, papel);
    guardada = { email, papel, identidade };
    // A falha não fica guardada: a próxima chamada tenta de novo.
    identidade.catch(() => {
      if (guardada?.identidade === identidade) guardada = null;
    });
  }
  return guardada!.identidade;
}
