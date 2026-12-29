import { filtrarPorNome } from '../shared/paginacaoLista';

export type OpcaoPersonagem = {
  id: string;
  nome: string;
  tipo: 'PC' | 'NPC' | 'Familiar' | 'Documento';
  /** Texto extra ao lado do tipo (ex.: "morto", "ligado a Lyra"). */
  detalhe?: string;
};

// Cabem na tela do celular com o teclado aberto; para o resto, continue digitando.
const LIMITE = 5;

/** Os primeiros resultados da busca e quantos ficaram de fora. */
export function buscarOpcoes(opcoes: readonly OpcaoPersonagem[], texto: string) {
  const achados = filtrarPorNome(opcoes, texto);
  const visiveis = achados.slice(0, LIMITE);
  return { visiveis, resto: achados.length - visiveis.length };
}
