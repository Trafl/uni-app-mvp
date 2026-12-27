import type { CodigoAtributo } from './tabelas';

export type AtributoEntrada = {
  codigo: CodigoAtributo;
  valor: number;
  dado: string;
  // Pontos sobrescritos por formas (Aura Para-Demônio etc., backlog).
  // Quando presente, substituem `valor` nos cálculos proporcionais.
  pontosOverride?: number;
};

export type MaestriaEntrada = {
  atributo: CodigoAtributo;
  acoesExtras?: number;
  // Aparece na origem das ações extras (F17.11).
  nome?: string;
};

export type ClasseTipo = 'fisico' | 'magico';
