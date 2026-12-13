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
};

export type ClasseTipo = 'fisico' | 'magico';
