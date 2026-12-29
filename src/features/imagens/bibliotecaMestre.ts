import { filtrarPorNome } from '../../shared/paginacaoLista';
import { supabase } from '../../shared/supabase';
import type { Papel } from '../auth/papel';
import type { FiltroTipoImagem, ImagemBiblioteca } from './bibliotecaImagens';

// Dados da aba Biblioteca (F19.1 e F19.2): o espaço dos dois bancos e as imagens, com o
// tamanho e, só para o mestre, onde cada uma é usada.

const KB = 1024;
const MB = 1024 * KB;

function numero(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

export function formatarTamanhoImagem(bytes: number): string {
  if (bytes < MB) return `${numero(Math.max(bytes / KB, 0.1))} KB`;
  return `${numero(bytes / MB)} MB`;
}

// ---------- espaço ----------

export type NivelEspaco = 'normal' | 'aviso' | 'cheio';

export type EspacoMedido = {
  nivel: NivelEspaco;
  /** De 0 a 100, para a barra. */
  percentual: number;
  livre: string;
  uso: string;
};

export type Banco = {
  nome: string;
  funcao: 'espaco_usado_storage' | 'espaco_usado_banco';
  limite: number;
  rotuloLimite: string;
  detalhe: string;
  avisos: Record<Exclude<NivelEspaco, 'normal'>, string>;
};

// O jogador não apaga imagens nem faz backup: só pode avisar.
export const AVISOS_JOGADOR: Banco['avisos'] = {
  aviso: 'Está enchendo. Avise o mestre.',
  cheio: 'Quase sem espaço. Avise o mestre.',
};

// Limites do plano gratuito do Supabase.
export const BANCOS: readonly Banco[] = [
  {
    nome: 'Banco de imagens',
    funcao: 'espaco_usado_storage',
    limite: 1024 * MB,
    rotuloLimite: '1 GB',
    detalhe: 'Imagens e PDFs do sistema',
    avisos: {
      aviso: 'Está enchendo. Ordene por "Maiores" para achar o que apagar.',
      cheio: 'Quase sem espaço: logo não dará para enviar imagens.',
    },
  },
  {
    nome: 'Banco de dados',
    funcao: 'espaco_usado_banco',
    limite: 500 * MB,
    rotuloLimite: '500 MB',
    detalhe: 'Fichas, itens, lore, guias e versões',
    avisos: {
      aviso: 'Está enchendo. Faça um backup em Sistema.',
      cheio: 'Quase sem espaço: logo o app pode parar de salvar. Faça um backup em Sistema.',
    },
  },
];

export function medirEspaco(usado: number, { limite, rotuloLimite }: Pick<Banco, 'limite' | 'rotuloLimite'>): EspacoMedido {
  const percentual = Math.min(100, (usado / limite) * 100);
  const texto = percentual < 1 ? 'menos de 1' : String(Math.floor(percentual));
  return {
    nivel: percentual >= 95 ? 'cheio' : percentual >= 80 ? 'aviso' : 'normal',
    percentual,
    livre: `${numero(Math.max(0, limite - usado) / MB)} MB livres`,
    uso: `${numero(usado / MB)} MB usados de ${rotuloLimite} (${texto}%)`,
  };
}

export async function buscarEspacoUsado(funcao: Banco['funcao']): Promise<number> {
  const { data, error } = await supabase.rpc(funcao);
  if (error) throw error;
  return Number(data ?? 0);
}

// ---------- imagens ----------

export type UsoImagem = { origem: string; nome: string; dono: string | null };

export type ImagemMestre = Omit<ImagemBiblioteca, 'usos'> & {
  bytes: number;
  usos: UsoImagem[];
};

export type FiltroUso = 'todas' | 'em_uso' | 'sem_uso';
export type OrdemMestre = 'recentes' | 'maiores' | 'mais_usadas';

export const ROTULO_TIPO: Record<string, string> = {
  pixel_art: 'Pixel art',
  ilustracao: 'Ilustração',
  retrato: 'Retrato',
};

// O banco devolve no máximo 1.000 linhas por pedido. Sem as páginas, uma imagem em uso
// poderia aparecer como "Sem uso".
const LINHAS_POR_PEDIDO = 1000;

export async function buscarTudo<T>(
  pedir: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const linhas: T[] = [];
  for (;;) {
    const { data, error } = await pedir(linhas.length, linhas.length + LINHAS_POR_PEDIDO - 1);
    if (error) throw error;
    linhas.push(...(data ?? []));
    if (!data || data.length < LINHAS_POR_PEDIDO) return linhas;
  }
}

// O banco só devolve ao jogador as imagens que ele pode ver: a pixel art compartilhada, as
// que ele enviou e as de conteúdo liberado para ele. O uso (que daria nomes ocultos) fica vazio.
export async function buscarImagensDaAba(papel: Papel): Promise<ImagemMestre[]> {
  const [midias, usos] = await Promise.all([
    buscarTudo((de, ate) =>
      supabase
        .from('midias')
        .select('id, bucket_id, caminho_storage, caminho_miniatura, largura, altura, bytes, nome, etiquetas, tipo, pixel_art_compartilhada, enviado_por, enviado_em')
        .order('enviado_em', { ascending: false })
        .order('id')
        .range(de, ate),
    ),
    papel === 'mestre'
      ? buscarTudo((de, ate) => supabase.rpc('usos_das_imagens').order('midia_id').range(de, ate))
      : [],
  ]);
  const porImagem = new Map(usos.map((linha) => [linha.midia_id, linha.usos as unknown as UsoImagem[]]));
  return midias.map((midia) => ({ ...midia, usos: porImagem.get(midia.id) ?? [] }));
}

export function filtrarImagensMestre(
  imagens: readonly ImagemMestre[],
  { busca, tipo, uso, ordem }: { busca: string; tipo: FiltroTipoImagem; uso: FiltroUso; ordem: OrdemMestre },
): ImagemMestre[] {
  const filtradas = filtrarPorNome(imagens, busca, (imagem) => imagem.etiquetas.join(' ')).filter(
    (imagem) =>
      (tipo === 'todos' || imagem.tipo === tipo) &&
      (uso === 'todas' || (imagem.usos.length > 0) === (uso === 'em_uso')),
  );
  return filtradas.sort((a, b) => {
    const diferenca =
      ordem === 'maiores' ? b.bytes - a.bytes : ordem === 'mais_usadas' ? b.usos.length - a.usos.length : 0;
    return diferenca || Date.parse(b.enviado_em) - Date.parse(a.enviado_em);
  });
}

export function textoUsos(quantidade: number): string {
  if (quantidade === 0) return 'Sem uso';
  return quantidade === 1 ? 'Usada em 1 lugar' : `Usada em ${quantidade} lugares`;
}

/** O nome de um lugar que usa a imagem, como "Ficha de Lia (retrato)". */
export function rotuloUso({ origem, nome, dono }: UsoImagem): string {
  switch (origem) {
    case 'icone':
      return `Ficha de ${nome} (ícone)`;
    case 'retrato':
      return `Ficha de ${nome} (retrato)`;
    case 'item':
      return `Item: ${nome}`;
    case 'lore':
      return `Lore: ${nome}`;
    case 'faccao':
      return `Facção: ${nome}`;
    case 'guia':
      return `Guia: ${nome}`;
    case 'conhecimento':
      return `Conhecimento de ${dono}: ${nome}`;
    case 'entrada':
      return `Ficha de ${dono}: ${nome}`;
    case 'anotacoes':
      return `Anotações de ${nome}`;
    case 'pericias':
      return `Perícias de ${nome}`;
    case 'maestrias':
      return `Maestrias de ${nome}`;
    case 'notas':
      return `Notas do mestre sobre ${nome}`;
    default:
      return nome;
  }
}

export function avisoApagar(quantidade: number): string {
  if (quantidade === 0) return 'A imagem não é usada em nenhum lugar.';
  if (quantidade === 1) return 'O lugar que a usa fica sem imagem.';
  return `Os ${quantidade} lugares que a usam ficam sem imagem.`;
}
