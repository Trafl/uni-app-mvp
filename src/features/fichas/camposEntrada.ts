import type { Json } from '../../tipos/database';

export type CampoEntrada = {
  chave: string;
  valor: string;
};

export function lerCamposEntrada(campos: Json): CampoEntrada[] {
  if (!Array.isArray(campos)) throw new Error('Os campos da entrada precisam ser uma lista.');

  return campos.map((campo, indice) => {
    if (
      typeof campo !== 'object' ||
      campo === null ||
      Array.isArray(campo) ||
      typeof campo.chave !== 'string' ||
      typeof campo.valor !== 'string'
    ) {
      throw new Error(`O campo ${indice + 1} da entrada é inválido.`);
    }
    return { chave: campo.chave, valor: campo.valor };
  });
}

export function validarCamposEntrada(campos: CampoEntrada[]): CampoEntrada[] {
  return campos.map((campo, indice) => {
    const chave = campo.chave.trim();
    if (!chave) throw new Error(`Informe a chave do campo ${indice + 1}.`);
    return { chave, valor: campo.valor };
  });
}
