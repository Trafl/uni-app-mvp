import { meioParaCima } from './aritmetica';
import { CAMPOS_BONUS, escalaDoCampo, type CampoBonus } from './bonus';
import { CODIGOS_ATRIBUTO, type CodigoAtributo } from './tabelas';
import type { AtributoEntrada } from './tipos';

// Efeitos de equipamento (F15.1, decisões do dono de 20/12/2026).
// - Todo efeito entra em cima da BASE: fixo soma o valor; percentual é valor%
//   da base sem nenhum equipamento (atributo base; passivo calculado com os
//   atributos base, sem bônus).
// - Os efeitos de dano só valem na ação com a arma: não entram na ficha.
// - Só equipamento ativo e na ficha conta (quem chama filtra).

export type AlvoEfeito = CodigoAtributo | CampoBonus | 'dano';
export type TipoEfeito = 'fixo' | 'percentual';

export const ALVOS_EFEITO: readonly AlvoEfeito[] = [...CODIGOS_ATRIBUTO, ...CAMPOS_BONUS, 'dano'];

export type EfeitoEquipamento = {
  alvo: AlvoEfeito;
  tipo: TipoEfeito;
  // Na unidade que a pessoa lê: 300 pontos, 2 (= 2%), 1,5 (= 1,5 m/s), 25 (= 25%).
  valor: number;
  // Nome do equipamento, para mostrar a origem. Nulo: quem olha não vê o item.
  origem: string | null;
  // Só em CON: conta também para Vida e Estamina (spec 6.10).
  contaRecursos?: boolean;
};

// A CON de equipamento fica fora da Vida e da Estamina, salvo efeito marcado.
export function contaParaRecursos(efeito: EfeitoEquipamento): boolean {
  return efeito.alvo !== 'CON' || efeito.contaRecursos === true;
}

// Quanto um efeito somou, já na unidade interna do campo.
export type ParcelaEfeito = {
  origem: string | null;
  tipo: TipoEfeito;
  valor: number;
  quantia: number;
};

export function ehAlvoAtributo(alvo: AlvoEfeito): alvo is CodigoAtributo {
  return (CODIGOS_ATRIBUTO as readonly string[]).includes(alvo);
}

export function ehAlvoPassivo(alvo: AlvoEfeito): alvo is CampoBonus {
  return (CAMPOS_BONUS as readonly string[]).includes(alvo);
}

// Arredonda meio para longe do zero, em inteiros (efeito negativo simétrico).
function arredondar(numerador: number, denominador: number): number {
  const sinal = numerador < 0 ? -1 : 1;
  return sinal * meioParaCima(Math.abs(numerador), denominador, 0);
}

// Valores com até duas casas (numeric(12,2) no banco) viram inteiros em centésimos.
function emCentesimos(valor: number): number {
  return Math.round(valor * 100);
}

// Quantia de um efeito sobre a base, na unidade interna do campo.
export function quantiaEfeito(
  efeito: Pick<EfeitoEquipamento, 'tipo' | 'valor'>,
  base: number,
  escala = 1,
): number {
  if (efeito.tipo === 'fixo') return arredondar(emCentesimos(efeito.valor) * escala, 100);
  // percentual: base × valor / 100, com valor em centésimos.
  return arredondar(base * emCentesimos(efeito.valor), 100 * 100);
}

function parcela(efeito: EfeitoEquipamento, base: number, escala = 1): ParcelaEfeito {
  return {
    origem: efeito.origem,
    tipo: efeito.tipo,
    valor: efeito.valor,
    quantia: quantiaEfeito(efeito, base, escala),
  };
}

export type AtributoComEfeitos = {
  codigo: CodigoAtributo;
  base: number;
  efeitos: number;
  total: number;
  parcelas: ParcelaEfeito[];
};

// Passo 1: atributo base + efeitos de atributo. Devolve as entradas prontas
// para o cálculo (valor já com equipamento) e o detalhe por atributo.
export function aplicarEfeitosAtributos(
  atributos: readonly AtributoEntrada[],
  efeitos: readonly EfeitoEquipamento[],
): { atributos: AtributoEntrada[]; detalhe: AtributoComEfeitos[] } {
  const detalhe: AtributoComEfeitos[] = [];
  const resultado = atributos.map((a) => {
    const base = a.pontosOverride ?? a.valor;
    const parcelas = efeitos.filter((e) => e.alvo === a.codigo).map((e) => parcela(e, base));
    const soma = parcelas.reduce((t, p) => t + p.quantia, 0);
    detalhe.push({ codigo: a.codigo, base, efeitos: soma, total: base + soma, parcelas });
    if (soma === 0) return { ...a };
    return a.pontosOverride === undefined
      ? { ...a, valor: a.valor + soma }
      : { ...a, pontosOverride: a.pontosOverride + soma };
  });
  return { atributos: resultado, detalhe };
}

// Passo 3: efeitos de passivo. `baseSemEquipamento` é o valor do campo
// calculado com os atributos base, sem bônus: é a base do percentual.
export function parcelasDoPassivo(
  campo: CampoBonus,
  baseSemEquipamento: number | null,
  efeitos: readonly EfeitoEquipamento[],
): ParcelaEfeito[] {
  const escala = escalaDoCampo(campo);
  return efeitos
    .filter((e) => e.alvo === campo)
    // Campo sem valor (ex.: ações por turno sem dado de AGI) só aceita fixo.
    .filter((e) => baseSemEquipamento !== null || e.tipo === 'fixo')
    .map((e) => parcela(e, baseSemEquipamento ?? 0, escala));
}

// Efeitos de dano ficam na arma: só valem na ação com ela (F15.3).
export function efeitosDeDano(efeitos: readonly EfeitoEquipamento[]): EfeitoEquipamento[] {
  return efeitos.filter((e) => e.alvo === 'dano');
}
