// Trechos de texto com imagens embutidas no padrão `![legenda](midia:ID)`.
// O `midia:ID` é uma referência interna gravada no markdown; a URL do Storage
// nunca é escrita no texto (spec 12.8).

const REGEX_IMAGEM_MIDIA = /!\[([^\]]*)\]\(midia:([0-9a-fA-F-]+)\)/g;

export type ComandoImagemAtivo = {
  inicio: number;
  fim: number;
  // Forma `/imagem <busca>`: um termo livre que casa nome e etiquetas.
  busca: string;
  // Forma `/imagem/<etiqueta>/<nome>`: filtro por etiqueta e por nome.
  // Quando a forma é de caminho, `busca` fica vazia e os filtros vêm preenchidos.
  etiqueta: string | null;
  nome: string | null;
};

export type SegmentoTexto = {
  tipo: 'texto';
  texto: string;
};

export type SegmentoImagem = {
  tipo: 'imagem';
  indice: number;
  midiaId: string;
  legenda: string;
};

export type SegmentoTextoImagem = SegmentoTexto | SegmentoImagem;

export function sanitizarLegenda(legenda: string): string {
  return legenda.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
}

export function montarImagemMarkdown(nomeImagem: string, midiaId: string): string {
  return `![${sanitizarLegenda(nomeImagem)}](midia:${midiaId})`;
}

// Devolve o trecho `/imagem ...` ou `/imagem/...` que termina na posição do
// cursor, se houver. Só reconhece o comando escrito por inteiro ("imagem"),
// na linha atual.
export function detectarComandoImagem(texto: string, cursor: number): ComandoImagemAtivo | null {
  if (cursor <= 0 || cursor > texto.length) return null;
  const inicioLinha = texto.lastIndexOf('\n', cursor - 1) + 1;
  const antesCursor = texto.slice(inicioLinha, cursor);
  const correspondencia = /(?:^|\s)\/imagem(?:[ \t]+(.*)|\/(.*))?$/.exec(antesCursor);
  if (!correspondencia) return null;

  const inicio = inicioLinha + correspondencia.index + correspondencia[0].indexOf('/');
  const trechoCaminho = correspondencia[2];
  if (trechoCaminho !== undefined) {
    const partes = trechoCaminho.split('/');
    return {
      inicio,
      fim: cursor,
      busca: '',
      etiqueta: partes[0] ?? '',
      nome: partes.slice(1).join('/'),
    };
  }
  return {
    inicio,
    fim: cursor,
    busca: (correspondencia[1] ?? '').trim(),
    etiqueta: null,
    nome: null,
  };
}

// Insere a imagem em uma linha própria, sem juntar com o texto ao redor.
export function inserirImagemNoTexto(
  texto: string,
  posicao: number,
  nomeImagem: string,
  midiaId: string,
): { texto: string; cursor: number } {
  const limite = Math.max(0, Math.min(posicao, texto.length));
  const antes = texto.slice(0, limite);
  const depois = texto.slice(limite);
  const imagem = montarImagemMarkdown(nomeImagem, midiaId);
  const prefixo = antes === '' || antes.endsWith('\n') ? '' : '\n';
  const sufixo = depois === '' || depois.startsWith('\n') ? '' : '\n';

  return {
    texto: `${antes}${prefixo}${imagem}${sufixo}${depois}`,
    cursor: antes.length + prefixo.length + imagem.length + sufixo.length,
  };
}

export function substituirComandoImagem(
  texto: string,
  comando: ComandoImagemAtivo,
  nomeImagem: string,
  midiaId: string,
): { texto: string; cursor: number } {
  const base = texto.slice(0, comando.inicio) + texto.slice(comando.fim);
  return inserirImagemNoTexto(base, comando.inicio, nomeImagem, midiaId);
}

export function extrairIdsMidia(texto: string): string[] {
  const ids: string[] = [];
  for (const correspondencia of texto.matchAll(REGEX_IMAGEM_MIDIA)) {
    const id = correspondencia[2];
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

// Quebra o markdown em trechos de texto e imagens embutidas, na ordem em que
// aparecem. O `indice` identifica a ocorrência para edição da legenda.
export function dividirSegmentosImagem(texto: string): SegmentoTextoImagem[] {
  const segmentos: SegmentoTextoImagem[] = [];
  let ultimo = 0;
  let indice = 0;

  for (const correspondencia of texto.matchAll(REGEX_IMAGEM_MIDIA)) {
    const inicio = correspondencia.index ?? 0;
    if (inicio > ultimo) {
      segmentos.push({ tipo: 'texto', texto: texto.slice(ultimo, inicio) });
    }
    segmentos.push({
      tipo: 'imagem',
      indice,
      midiaId: correspondencia[2],
      legenda: correspondencia[1],
    });
    indice += 1;
    ultimo = inicio + correspondencia[0].length;
  }
  if (ultimo < texto.length) {
    segmentos.push({ tipo: 'texto', texto: texto.slice(ultimo) });
  }
  return segmentos;
}

// Troca a legenda da enésima imagem embutida (0-based), sem mexer no `midia:ID`.
export function substituirLegendaImagem(
  texto: string,
  indice: number,
  legenda: string,
): string {
  let atual = -1;
  let resultado = '';
  let ultimo = 0;

  for (const correspondencia of texto.matchAll(REGEX_IMAGEM_MIDIA)) {
    const inicio = correspondencia.index ?? 0;
    resultado += texto.slice(ultimo, inicio);
    atual += 1;
    if (atual === indice) {
      resultado += `![${sanitizarLegenda(legenda)}](midia:${correspondencia[2]})`;
    } else {
      resultado += correspondencia[0];
    }
    ultimo = inicio + correspondencia[0].length;
  }
  resultado += texto.slice(ultimo);
  return resultado;
}
