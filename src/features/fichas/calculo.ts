import { supabase } from '../../shared/supabase';
import type { Database } from '../../tipos/database';
import type { AtributoFicha } from './atributos';
import { aplicarBonus, CAMPOS_BONUS, escalaDoCampo, type BonusItem, type CampoBonus } from './regras/bonus';
import {
  aplicarEfeitosAtributos,
  contaParaRecursos,
  parcelasDoPassivo,
  type AtributoComEfeitos,
  type EfeitoEquipamento,
  type ParcelaEfeito,
} from './regras/efeitos';
import { calcularPassivos, type Passivos } from './regras/passivos';

export type { EfeitoEquipamento } from './regras/efeitos';
import { calcularRecursos, excedentePm, tetoPm, type Recursos } from './regras/recursos';
import type { AtributoEntrada, ClasseTipo, MaestriaEntrada } from './regras/tipos';
import { TETO_REDUCAO } from './regras/tabelas';
import { compartilharLeitura, descartarLeiturasFicha } from './leiturasFicha';

export type FichaSistema = Database['public']['Tables']['ficha_sistema']['Row'];
export type BonusFicha = Database['public']['Tables']['bonus_ficha']['Row'];

export type MaestriaResumo = {
  atributo: AtributoEntrada['codigo'];
  acoesExtras: number;
};

// Campos de ficha_sistema editáveis na aba Ficha.
export type CamposRecursos = Pick<
  FichaSistema,
  | 'nivel'
  | 'resets'
  | 'classe_tipo'
  | 'hp_base'
  | 'estamina_base'
  | 'pm_base'
  | 'hp_atual'
  | 'estamina_atual'
  | 'pm_atual'
  | 'bonus_sorte'
  | 'pontos_fisicos_reservados'
>;

// Campos de energia de ficha_sistema (spec 5.12).
export type CamposEnergia = Pick<
  FichaSistema,
  | 'nivel_energetico'
  | 'categoria_energia'
  | 'pontos_refinamento'
  | 'polaridade'
>;

export function buscarFichaSistema(personagemId: string): Promise<FichaSistema | null> {
  return compartilharLeitura(`ficha_sistema:${personagemId}`, async () => {
    const { data, error } = await supabase
      .from('ficha_sistema')
      .select('*')
      .eq('personagem_id', personagemId)
      .maybeSingle();
    if (error) throw error;
    return data;
  });
}

export async function salvarFichaSistema(
  personagemId: string,
  campos: Partial<FichaSistema>,
): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase
    .from('ficha_sistema')
    .update(campos)
    .eq('personagem_id', personagemId);
  if (error) throw error;
}

export function buscarBonus(personagemId: string): Promise<BonusFicha[]> {
  return compartilharLeitura(`bonus_ficha:${personagemId}`, async () => {
    const { data, error } = await supabase
      .from('bonus_ficha')
      .select('*')
      .eq('personagem_id', personagemId)
      .order('ordem')
      .order('criado_em');
    if (error) throw error;
    return data ?? [];
  });
}

export async function criarBonus(
  personagemId: string,
  campo: CampoBonus,
  valor: number,
  nota: string,
): Promise<void> {
  descartarLeiturasFicha();
  const { data: max, error: erroMax } = await supabase
    .from('bonus_ficha')
    .select('ordem')
    .eq('personagem_id', personagemId)
    .order('ordem', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (erroMax) throw erroMax;
  const { error } = await supabase.from('bonus_ficha').insert({
    personagem_id: personagemId,
    campo,
    valor,
    nota: nota.trim(),
    ordem: (max?.ordem ?? -1) + 1,
  });
  if (error) throw error;
}

export async function atualizarBonus(
  id: string,
  campos: { valor?: number; nota?: string },
): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.from('bonus_ficha').update(campos).eq('id', id);
  if (error) throw error;
}

export async function apagarBonus(id: string): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.from('bonus_ficha').delete().eq('id', id);
  if (error) throw error;
}

// Efeitos dos equipamentos ativos na ficha (F15.2), com o nome do item como
// origem. A RLS do item vale aqui: o jogador só recebe o que pode ver.
export function buscarEfeitosAtivos(personagemId: string): Promise<EfeitoEquipamento[]> {
  return compartilharLeitura(`efeitos_ativos:${personagemId}`, async () => {
    const { data, error } = await supabase
      .from('efeitos_item')
      .select('alvo, tipo, valor, ordem, conta_recursos, itens!inner(nome, ativo, categoria, personagem_id)')
      .eq('itens.personagem_id', personagemId)
      .eq('itens.ativo', true)
      .eq('itens.categoria', 'equipamento')
      .order('ordem');
    if (error) throw error;
    return (data ?? []).map((linha) => ({
      alvo: linha.alvo as EfeitoEquipamento['alvo'],
      tipo: linha.tipo === 'percentual' ? 'percentual' : 'fixo',
      valor: Number(linha.valor),
      origem: linha.itens.nome,
      contaRecursos: linha.conta_recursos,
    }));
  });
}

export function buscarMaestriasResumo(personagemId: string): Promise<MaestriaResumo[]> {
  return compartilharLeitura(`maestrias_resumo:${personagemId}`, async () => {
    const { data, error } = await supabase
      .from('maestrias_personagem')
      .select('atributo, acoes_extras')
      .eq('personagem_id', personagemId);
    if (error) throw error;
    return (data ?? []).map((m) => ({
      atributo: m.atributo as AtributoEntrada['codigo'],
      acoesExtras: m.acoes_extras ?? 0,
    }));
  });
}

export function atributosParaCalculo(atributos: readonly AtributoFicha[]): AtributoEntrada[] {
  return atributos.map((a) => ({ codigo: a.codigo, valor: a.valor, dado: a.dado }));
}

// ---------- modelo de exibição ----------

export type LinhaBonus = {
  campo: CampoBonus;
  rotulo: string;
  calculado: number | null;
  bonus: number;
  total: number | null;
  bonusItens: BonusItem[];
  // Soma dos efeitos de equipamento ativos (F15.1) e o detalhe por origem.
  efeitos: number;
  efeitosItens: ParcelaEfeito[];
  // Teto que cortou o total (reduções e PM); nulo quando nada foi cortado.
  cortadoEm: number | null;
};

// Energia calculada (spec 5.12). O bônus é em % e não entra em nenhuma conta.
export type EnergiaCalculada = { teto: number; excedente: number; bonus: number };

export const ROTULOS_BONUS: Record<CampoBonus, string> = {
  hp: 'HP máximo',
  estamina: 'Estamina máxima',
  pm: 'PM máximo',
  carga: 'Carga',
  velocidade: 'Velocidade',
  reducao_fisica: 'Redução física',
  reducao_magica: 'Redução mágica',
  acoes_rapidas: 'Ações rápidas',
  acoes_turno: 'Ações por turno',
};

export const ORDEM_BONUS = CAMPOS_BONUS;

export type VisaoCalculo = {
  recursos: Recursos;
  passivos: Passivos;
  linhas: LinhaBonus[];
  // Atributos com os efeitos de equipamento (base, efeitos e total).
  atributos: AtributoComEfeitos[];
  energia: EnergiaCalculada;
};

// O bônus manual é guardado na unidade da tela (2 = 2%); o cálculo usa a
// unidade interna do campo (décimos em velocidade e reduções).
function bonusDoCampo(bonus: readonly BonusFicha[], campo: CampoBonus): BonusItem[] {
  const escala = escalaDoCampo(campo);
  return bonus
    .filter((b) => b.campo === campo)
    .map((b) => ({ valor: Math.round(b.valor * escala), nota: b.nota }));
}

export function montarVisaoCalculo(entrada: {
  sistema: FichaSistema;
  atributos: readonly AtributoFicha[];
  bonus: readonly BonusFicha[];
  maestrias: readonly MaestriaEntrada[];
  // Efeitos dos equipamentos ativos na ficha (F15.1). Sem eles, nada muda.
  efeitos?: readonly EfeitoEquipamento[];
}): VisaoCalculo {
  const { sistema, atributos, bonus, maestrias, efeitos = [] } = entrada;
  const atributosBase = atributosParaCalculo(atributos);
  const classeTipo = sistema.classe_tipo as ClasseTipo;

  // Ordem (spec 5.11): atributo base + efeitos de atributo → recursos e passivos
  // → efeitos de recurso e de passivo → bônus manuais → tetos.
  const comEquipamento = aplicarEfeitosAtributos(atributosBase, efeitos);
  // Vida e Estamina só veem a CON dos efeitos marcados para isso (spec 6.10).
  const paraRecursos = aplicarEfeitosAtributos(atributosBase, efeitos.filter(contaParaRecursos));
  const camposDe = (atributosCalc: AtributoEntrada[], atributosRecursos: AtributoEntrada[]) => {
    const recursos = calcularRecursos({
      nivel: sistema.nivel,
      resets: sistema.resets,
      classeTipo,
      hpBase: sistema.hp_base,
      estaminaBase: sistema.estamina_base,
      pmBase: sistema.pm_base,
      atributos: atributosRecursos,
    });
    const passivos = calcularPassivos({ atributos: atributosCalc, maestrias });
    const calculados: Record<CampoBonus, number | null> = {
      hp: recursos.hpMaximo,
      estamina: recursos.estaminaMaxima,
      pm: recursos.pmMaximo,
      carga: passivos.carga,
      velocidade: passivos.velocidade,
      reducao_fisica: passivos.reducaoFisica,
      reducao_magica: passivos.reducaoMagica,
      acoes_rapidas: passivos.acoesRapidas,
      acoes_turno: passivos.acoesPorTurno,
    };
    return { recursos, passivos, calculados };
  };
  const { recursos, passivos, calculados } = camposDe(comEquipamento.atributos, paraRecursos.atributos);
  // Base do percentual de passivo: calculado com os atributos base, sem bônus.
  const semEquipamento = efeitos.length > 0 ? camposDe(atributosBase, atributosBase) : null;
  const baseDoPercentual = semEquipamento?.calculados ?? calculados;
  // O poder total é do personagem: conta os atributos base, sem equipamento.
  const passivosVisao: Passivos = semEquipamento
    ? { ...passivos, poderTotal: semEquipamento.passivos.poderTotal }
    : passivos;

  const teto = tetoPm(sistema.nivel_energetico, sistema.categoria_energia);
  const tetos: Partial<Record<CampoBonus, number>> = { ...TETO_REDUCAO[classeTipo], pm: teto };

  const linhas: LinhaBonus[] = ORDEM_BONUS.map((campo) => {
    const itens = bonusDoCampo(bonus, campo);
    const parcelas = parcelasDoPassivo(campo, baseDoPercentual[campo], efeitos);
    const somaEfeitos = parcelas.reduce((t, p) => t + p.quantia, 0);
    // Efeitos e bônus manuais somam juntos antes do teto.
    const aplicado = aplicarBonus(
      campo,
      calculados[campo],
      [...parcelas.map((p) => ({ valor: p.quantia, nota: p.origem })), ...itens],
      { tetoTotal: tetos[campo] },
    );
    const semTeto = (aplicado.calculado ?? 0) + aplicado.bonus;
    return {
      campo,
      rotulo: ROTULOS_BONUS[campo],
      calculado: aplicado.calculado,
      bonus: aplicado.bonus - somaEfeitos,
      total: aplicado.total,
      bonusItens: itens,
      efeitos: somaEfeitos,
      efeitosItens: parcelas,
      cortadoEm: aplicado.total !== null && aplicado.total < semTeto ? aplicado.total : null,
    };
  });

  // Na classe Física o excedente conta só INT + VON; na Mágica, o PM inteiro,
  // com equipamento e bônus manuais (Códice, capítulo 6).
  const linhaPm = linhas.find((l) => l.campo === 'pm')!;
  const pmDoExcedente =
    classeTipo === 'magico'
      ? (linhaPm.calculado ?? 0) + linhaPm.efeitos + linhaPm.bonus
      : recursos.pm.atributos;
  const excedente = excedentePm(pmDoExcedente, teto);

  return {
    recursos,
    passivos: passivosVisao,
    linhas,
    atributos: comEquipamento.detalhe,
    energia: { teto, excedente: excedente.quantia, bonus: excedente.bonus },
  };
}

export function formatarInteiro(valor: number | null): string {
  return valor === null ? '—' : valor.toLocaleString('pt-BR');
}

// Valor atual de Vida, Estamina ou PM: vazio é o máximo, e o que ficou acima do
// máximo aparece no máximo. O valor gravado não muda (spec 5.11).
export function valorAtual(gravado: number | null, maximo: number): number {
  return gravado === null ? maximo : Math.min(gravado, maximo);
}

// Multiplicador do dado, sempre inteiro: ×130, ×1.300.
export function formatarMultiplicador(valor: number | null): string {
  return valor === null ? '—' : `×${formatarInteiro(valor)}`;
}

const SUFIXOS_PASSIVO: Record<string, string> = {
  carga: ' kg',
  velocidade: ' m/s',
  reducao_fisica: '%',
  reducao_magica: '%',
};

// Valor de passivo vindo do cálculo (unidade interna) formatado para a tela.
export function formatarPassivo(campo: string, valor: number | null): string {
  if (valor === null) return '—';
  const escala = escalaDoCampo(campo);
  const texto = escala === 1 ? formatarInteiro(valor) : formatarDecimal(valor / escala, 1);
  return `${texto}${SUFIXOS_PASSIVO[campo] ?? ''}`;
}

// Percentual de 0 a 100 de uma redução (unidade interna em décimos), para barras.
export function percentualReducao(valor: number): number {
  return Math.min(100, Math.max(0, valor / escalaDoCampo('reducao_fisica')));
}

export function formatarDecimal(valor: number | null, casas = 1): string {
  return valor === null ? '—' : valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}
