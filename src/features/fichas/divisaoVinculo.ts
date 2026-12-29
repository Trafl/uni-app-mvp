import { supabase } from '../../shared/supabase';
import { buscarCalculo, montarVisaoCalculo, type LeituraCalculo } from './calculo';
import { descartarLeiturasFicha } from './leiturasFicha';
import { RECURSOS_DIVISAO, type AlvoDivisao, type RecursoDivisao } from './regras/divisao';
import { AFINIDADE_A_CADA, AFINIDADE_MAX, CODIGOS_ATRIBUTO } from './regras/tabelas';

// Divisão de status de um vínculo (F17.10, spec 5.14): o que a tela mostra e o
// que grava. A conta fica em regras/divisao.ts e na função divisao_recebida.

/** Do lado do familiar. */
export type SentidoDivisao = 'recebe' | 'da' | 'dois';

export type Divisao = {
  ligada: boolean;
  /** 0 é o começo: ligada, ainda não divide nada. O mestre escolhe de 1 a 100. */
  porcentagem: number;
  sentido: SentidoDivisao;
  alvos: readonly AlvoDivisao[];
};

export const TODOS_ALVOS: readonly AlvoDivisao[] = [...CODIGOS_ATRIBUTO, ...RECURSOS_DIVISAO];
export const ROTULO_RECURSO_DIVISAO: Record<RecursoDivisao, string> = { hp: 'Vida', estamina: 'Estamina', pm: 'PM' };

export const enumerar = (itens: readonly string[]) =>
  itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;

/** "dos atributos base e do máximo de Vida". Vazio com nada marcado. */
export function coisasDivididas(alvos: readonly AlvoDivisao[]): string {
  const siglas = CODIGOS_ATRIBUTO.filter((c) => alvos.includes(c));
  const maximos = RECURSOS_DIVISAO.filter((r) => alvos.includes(r)).map((r) => ROTULO_RECURSO_DIVISAO[r]);
  const partes: string[] = [];
  if (siglas.length === CODIGOS_ATRIBUTO.length) partes.push('dos atributos base');
  else if (siglas.length > 0) partes.push(`de ${enumerar(siglas)} (valor base)`);
  if (maximos.length > 0) partes.push(`do máximo de ${enumerar(maximos)}`);
  return partes.join(' e ');
}

/** A divisão numa frase: o resumo do mestre e o que o jogador lê. */
export function fraseDivisao(familiar: string, dono: string, { porcentagem, sentido, alvos }: Divisao): string {
  const coisas = coisasDivididas(alvos);
  if (!coisas) return 'Nada marcado: este vínculo ainda não divide nada.';
  if (porcentagem === 0) return 'Com 0%, este vínculo ainda não divide nada.';
  const quanto = `${porcentagem}% ${coisas}. Quem cede não perde nada.`;
  if (sentido === 'recebe') return `${familiar} recebe de ${dono} ${quanto}`;
  if (sentido === 'da') return `${dono} recebe de ${familiar} ${quanto}`;
  return `${familiar} e ${dono} recebem um do outro ${quanto}`;
}

/** As faixas de afinidade com o mesmo bônus: "1", "2 e 3", …, "10". */
export function faixasAfinidade(): { rotulo: string; afinidade: number }[] {
  return Array.from({ length: Math.floor(AFINIDADE_MAX / AFINIDADE_A_CADA) + 1 }, (_, degrau) => {
    const de = Math.max(1, degrau * AFINIDADE_A_CADA);
    const ate = Math.min(AFINIDADE_MAX, (degrau + 1) * AFINIDADE_A_CADA - 1);
    return { afinidade: de, rotulo: de === ate ? `${de}` : `${de} e ${ate}` };
  });
}

/** "+1,5%" */
export const formatarPorcento = (valor: number) => `+${valor.toLocaleString('pt-BR')}%`;

/** Um dos lados do vínculo passa Vida, Estamina ou PM ao outro. */
export function passaRecursos(divisao: Divisao, lado: 'familiar' | 'dono'): boolean {
  const da = divisao.sentido === 'dois' || divisao.sentido === (lado === 'familiar' ? 'da' : 'recebe');
  return divisao.ligada && divisao.porcentagem > 0 && da && RECURSOS_DIVISAO.some((r) => divisao.alvos.includes(r));
}

export async function salvarDivisao(familiarId: string, divisao: Divisao): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.rpc('salvar_divisao', {
    p_familiar: familiarId,
    p_ligada: divisao.ligada,
    p_porcentagem: divisao.porcentagem,
    p_sentido: divisao.sentido,
    p_alvos: [...divisao.alvos],
  });
  if (error) throw error;
}

/** O máximo que a ficha tem sem o que veio de outra divisão: o recebido não é repassado. */
export function maximosProprios(dados: Omit<LeituraCalculo, 'visao' | 'recebidos'>): Record<RecursoDivisao, number> {
  const { linhas } = montarVisaoCalculo({ ...dados, recebidos: [] });
  const total = (campo: RecursoDivisao) => linhas.find((l) => l.campo === campo)?.total ?? 0;
  return { hp: total('hp'), estamina: total('estamina'), pm: total('pm') };
}

/**
 * Grava nos vínculos o máximo próprio de Vida, Estamina e PM de um personagem.
 * O banco não sabe calculá-lo. Só quem edita a ficha pode. Diz se algo mudou.
 */
export async function gravarMaximos(personagemId: string): Promise<boolean> {
  const dados = await buscarCalculo(personagemId);
  if (!dados) return false;
  const { hp, estamina, pm } = maximosProprios(dados);
  descartarLeiturasFicha();
  const { data, error } = await supabase.rpc('gravar_maximos_divisao', {
    p_personagem: personagemId,
    p_hp: hp,
    p_estamina: estamina,
    p_pm: pm,
  });
  if (error) throw error;
  return data === true;
}
