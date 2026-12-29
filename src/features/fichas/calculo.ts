import { supabase } from '../../shared/supabase';
import type { Database } from '../../tipos/database';
import { buscarAtributos, type AtributoFicha } from './atributos';
import { aplicarBonus, CAMPOS_BONUS, escalaDoCampo, type CampoBonus } from './regras/bonus';
import {
  aplicarEfeitosAtributos,
  contaParaRecursos,
  parcelasDoPassivo,
  type EfeitoEquipamento,
} from './regras/efeitos';
import { parcelasRecebidas, recebidosPorDoador, somarRecebidos, type Recebido } from './regras/divisao';
import {
  ATRIBUTOS_DO_CAMPO,
  parcelaPeloAtributo,
  parcelasDeEquipamento,
  somarParcelas,
  type ParcelaOrigem,
} from './regras/origens';
import { calcularPassivos, type Passivos } from './regras/passivos';

export type { EfeitoEquipamento } from './regras/efeitos';
export type { Recebido } from './regras/divisao';
import { calcularRecursos, excedentePm, tetoPm, type Recursos } from './regras/recursos';
import type { AtributoEntrada, ClasseTipo, MaestriaEntrada } from './regras/tipos';
import { TETO_REDUCAO, type CodigoAtributo } from './regras/tabelas';
import { compartilharLeitura, descartarLeiturasFicha } from './leiturasFicha';

export type FichaSistema = Database['public']['Tables']['ficha_sistema']['Row'];
export type BonusFicha = Database['public']['Tables']['bonus_ficha']['Row'];

export type MaestriaResumo = {
  atributo: AtributoEntrada['codigo'];
  acoesExtras: number;
  nome: string;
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
      .select('atributo, acoes_extras, nome')
      .eq('personagem_id', personagemId)
      .order('ordem')
      .order('criado_em');
    if (error) throw error;
    return (data ?? []).map((m) => ({
      atributo: m.atributo as AtributoEntrada['codigo'],
      acoesExtras: m.acoes_extras ?? 0,
      nome: m.nome,
    }));
  });
}

// O que a ficha recebe pela divisão de status (F17.10). O banco faz a
// porcentagem: quem vê esta ficha não precisa ler a de quem dá.
export function buscarRecebidos(personagemId: string): Promise<Recebido[]> {
  return compartilharLeitura(`divisao_recebida:${personagemId}`, async () => {
    // Por GET, para o service worker guardar a resposta: sem ela, a ficha não abre offline.
    const { data, error } = await supabase.rpc('divisao_recebida', { p_personagem: personagemId }, { get: true });
    if (error) throw error;
    return (data ?? []).map((linha) => ({
      alvo: linha.alvo as Recebido['alvo'],
      quantia: linha.valor,
      deId: linha.de_id,
      nome: linha.de_nome,
    }));
  });
}

export type LeituraCalculo = {
  sistema: FichaSistema;
  atributos: AtributoFicha[];
  bonus: BonusFicha[];
  maestrias: MaestriaResumo[];
  efeitos: EfeitoEquipamento[];
  recebidos: Recebido[];
  visao: VisaoCalculo;
};

/** Tudo o que entra na conta de uma ficha, e a conta pronta. Nulo sem ficha de sistema. */
export async function buscarCalculo(personagemId: string): Promise<LeituraCalculo | null> {
  const [sistema, atributos, bonus, maestrias, efeitos, recebidos] = await Promise.all([
    buscarFichaSistema(personagemId),
    buscarAtributos(personagemId),
    buscarBonus(personagemId),
    buscarMaestriasResumo(personagemId),
    buscarEfeitosAtivos(personagemId),
    buscarRecebidos(personagemId),
  ]);
  if (!sistema) return null;
  const dados = { sistema, atributos, bonus, maestrias, efeitos, recebidos };
  return { ...dados, visao: montarVisaoCalculo(dados) };
}

export function atributosParaCalculo(atributos: readonly AtributoFicha[]): AtributoEntrada[] {
  return atributos.map((a) => ({ codigo: a.codigo, valor: a.valor, dado: a.dado }));
}

// ---------- modelo de exibição ----------

export type LinhaBonus = {
  campo: CampoBonus;
  rotulo: string;
  // O que a ficha dá sozinha, com os atributos base (F17.11).
  calculado: number | null;
  // Tudo o que vem de fora: a soma das parcelas.
  bonus: number;
  total: number | null;
  // De onde veio cada parte do bônus. Calculado + parcelas = total, antes do teto.
  parcelas: ParcelaOrigem[];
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

export type AtributoVisao = {
  codigo: CodigoAtributo;
  base: number;
  total: number;
  parcelas: ParcelaOrigem[];
};

export type VisaoCalculo = {
  // Com a CON, a INT e a VON que vêm de fora.
  recursos: Recursos;
  // Só com os atributos base: a conta do "calculado".
  recursosBase: Recursos;
  passivos: Passivos;
  linhas: LinhaBonus[];
  // Valor base de cada atributo, o que veio de fora e o total.
  atributos: AtributoVisao[];
  energia: EnergiaCalculada;
};

// O bônus manual é guardado na unidade da tela (2 = 2%); o cálculo usa a
// unidade interna do campo (décimos em velocidade e reduções).
function parcelasManuais(bonus: readonly BonusFicha[], campo: CampoBonus): ParcelaOrigem[] {
  const escala = escalaDoCampo(campo);
  return bonus
    .filter((b) => b.campo === campo)
    .map((b) => ({ tipo: 'manual' as const, nome: b.nota?.trim() || null, quantia: Math.round(b.valor * escala) }))
    .filter((p) => p.quantia !== 0);
}

// Ações por turno: as maestrias de AGI com ação extra.
function parcelasDeMaestria(maestrias: readonly MaestriaEntrada[]): ParcelaOrigem[] {
  return maestrias
    .filter((m) => m.atributo === 'AGI' && m.acoesExtras)
    .map((m) => ({ tipo: 'maestria', nome: m.nome?.trim() || null, quantia: m.acoesExtras! }));
}

export function montarVisaoCalculo(entrada: {
  sistema: FichaSistema;
  atributos: readonly AtributoFicha[];
  bonus: readonly BonusFicha[];
  maestrias: readonly MaestriaEntrada[];
  // Efeitos dos equipamentos ativos na ficha (F15.1). Sem eles, nada muda.
  efeitos?: readonly EfeitoEquipamento[];
  // O que vem da divisão de status com um familiar (F17.10).
  recebidos?: readonly Recebido[];
}): VisaoCalculo {
  const { sistema, atributos, bonus, maestrias, efeitos = [], recebidos = [] } = entrada;
  const atributosBase = atributosParaCalculo(atributos);
  const classeTipo = sistema.classe_tipo as ClasseTipo;

  // Ordem (spec 5.11): atributo base + efeitos de atributo + o que vem de
  // familiar → recursos e passivos
  // → efeitos de recurso e de passivo → bônus manuais → tetos.
  const comEquipamento = aplicarEfeitosAtributos(atributosBase, efeitos);
  // Vida e Estamina só veem a CON dos efeitos marcados para isso (spec 6.10).
  const paraRecursos = aplicarEfeitosAtributos(atributosBase, efeitos.filter(contaParaRecursos));
  const camposDe = (
    atributosCalc: AtributoEntrada[],
    atributosRecursos: AtributoEntrada[],
    comMaestrias: readonly MaestriaEntrada[],
  ) => {
    const recursos = calcularRecursos({
      nivel: sistema.nivel,
      resets: sistema.resets,
      classeTipo,
      hpBase: sistema.hp_base,
      estaminaBase: sistema.estamina_base,
      pmBase: sistema.pm_base,
      atributos: atributosRecursos,
    });
    const passivos = calcularPassivos({ atributos: atributosCalc, maestrias: comMaestrias });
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
  // A CON recebida não muda a Vida nem a Estamina: por isso ela sai de paraRecursos.
  const paraRecursosRecebidos = recebidos.filter((r) => r.alvo !== 'CON');
  const comRecebidos = (lista: readonly Recebido[], daLista: readonly Recebido[]) =>
    camposDe(
      somarRecebidos(comEquipamento.atributos, lista),
      somarRecebidos(paraRecursos.atributos, daLista),
      maestrias,
    );
  const completo = comRecebidos(recebidos, paraRecursosRecebidos);
  const { recursos } = completo;
  // Base do percentual de passivo: os atributos base e as maestrias, sem bônus.
  const semEquipamento = camposDe(atributosBase, atributosBase, maestrias);
  // O que a ficha dá sozinha: nem as ações extras das maestrias entram.
  const daFicha = camposDe(atributosBase, atributosBase, []);
  // O poder total é do personagem: conta os atributos base, sem equipamento.
  const passivos: Passivos = { ...completo.passivos, poderTotal: semEquipamento.passivos.poderTotal };

  const visaoAtributos = comEquipamento.detalhe.map(
    ({ codigo, base, total, parcelas }): AtributoVisao => ({
      codigo,
      base,
      total: total + somarParcelas(parcelasRecebidas(recebidos, codigo)),
      parcelas: [...parcelasDeEquipamento(parcelas), ...parcelasRecebidas(recebidos, codigo)],
    }),
  );
  // As parcelas de atributo que contam para o campo: na Vida e na Estamina, só
  // a CON marcada.
  const fontesDoCampo = (campo: CampoBonus) =>
    (campo === 'hp' || campo === 'estamina'
      ? paraRecursos.detalhe.map((a) => ({ codigo: a.codigo, parcelas: parcelasDeEquipamento(a.parcelas) }))
      : visaoAtributos
    ).filter((a) => ATRIBUTOS_DO_CAMPO[campo].includes(a.codigo));

  // No PM, o que vem pela INT e VON de cada familiar tem linha própria (F17.10):
  // a conta é uma soma, e dá para dizer quanto veio de cada um.
  const pmPorDoador: ParcelaOrigem[] = [];
  let recebidosAteAqui: Recebido[] = [];
  let pmAteAqui = comRecebidos([], []).recursos.pmMaximo;
  for (const doDoador of recebidosPorDoador(paraRecursosRecebidos)) {
    recebidosAteAqui = [...recebidosAteAqui, ...doDoador];
    const pm = comRecebidos([], recebidosAteAqui).recursos.pmMaximo;
    pmPorDoador.push(
      ...parcelaPeloAtributo(
        pm - pmAteAqui,
        ATRIBUTOS_DO_CAMPO.pm.map((codigo) => ({ codigo, parcelas: parcelasRecebidas(doDoador, codigo) })),
      ),
    );
    pmAteAqui = pm;
  }
  // O resto do PM é do equipamento.
  const fontesDoPm = comEquipamento.detalhe
    .filter((a) => ATRIBUTOS_DO_CAMPO.pm.includes(a.codigo))
    .map((a) => ({ codigo: a.codigo, parcelas: parcelasDeEquipamento(a.parcelas) }));

  const teto = tetoPm(sistema.nivel_energetico, sistema.categoria_energia);
  const tetos: Partial<Record<CampoBonus, number>> = { ...TETO_REDUCAO[classeTipo], pm: teto };

  const linhas: LinhaBonus[] = ORDEM_BONUS.map((campo) => {
    const calculado = daFicha.calculados[campo];
    // As maestrias saem daqui para não contar duas vezes: têm parcela própria.
    const extras = campo === 'acoes_turno' && calculado !== null ? parcelasDeMaestria(maestrias) : [];
    const peloAtributo = (completo.calculados[campo] ?? 0) - (calculado ?? 0) - somarParcelas(extras);
    const parcelas = [
      ...(campo === 'pm'
        ? [...parcelaPeloAtributo(peloAtributo - somarParcelas(pmPorDoador), fontesDoPm), ...pmPorDoador]
        : parcelaPeloAtributo(peloAtributo, fontesDoCampo(campo))),
      ...parcelasDeEquipamento(parcelasDoPassivo(campo, semEquipamento.calculados[campo], efeitos)),
      ...parcelasRecebidas(recebidos, campo),
      ...extras,
      ...parcelasManuais(bonus, campo),
    ];
    // Tudo o que vem de fora soma junto antes do teto.
    const { bonus: soma, total } = aplicarBonus(
      campo,
      calculado,
      parcelas.map((p) => ({ valor: p.quantia })),
      { tetoTotal: tetos[campo] },
    );
    return {
      campo,
      rotulo: ROTULOS_BONUS[campo],
      calculado,
      bonus: soma,
      total,
      parcelas,
      cortadoEm: total !== null && total < (calculado ?? 0) + soma ? total : null,
    };
  });

  // Na classe Física o excedente conta INT + VON, ou o piso de 300 (mestre,
  // 29/12/2026); na Mágica, o PM inteiro, com equipamento e bônus manuais.
  const linhaPm = linhas.find((l) => l.campo === 'pm')!;
  const pmDoExcedente = classeTipo === 'magico' ? (linhaPm.calculado ?? 0) + linhaPm.bonus : recursos.pmMaximo;
  const excedente = excedentePm(pmDoExcedente, teto);

  return {
    recursos,
    recursosBase: daFicha.recursos,
    passivos,
    linhas,
    atributos: visaoAtributos,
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

// Bônus com o sinal escrito: "+1.500", "−2,0%".
export function formatarBonus(campo: string, valor: number): string {
  return `${valor < 0 ? '−' : '+'}${formatarPassivo(campo, Math.abs(valor))}`;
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
