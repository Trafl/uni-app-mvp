import type { DadosBackup } from './dados';

// F10.2 — documentos da lore e conhecimentos como .md, com `midia:ID`
// trocado por caminho relativo para a pasta de imagens do ZIP.

export type ArquivoMarkdown = {
  caminho: string; // caminho dentro do ZIP, ex.: 'documentos/x.md'
  conteudo: string;
};

const REFERENCIA_MIDIA = /midia:([0-9a-fA-F-]{36})/g;
const DIACRITICOS = new RegExp('[\\u0300-\\u036f]', 'g');
const PROIBIDOS = new RegExp('[\\\\/:*?"<>|\\u0000-\\u001f]', 'g');

// Nome de arquivo seguro: sem caracteres proibidos em Windows/Linux e
// sempre com o começo do id para não haver colisão entre títulos iguais.
export function nomeArquivoMarkdown(titulo: string, id: string, prefixo: string): string {
  const limpo = titulo
    .normalize('NFD')
    .replace(DIACRITICOS, '')
    .replace(PROIBIDOS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  const base = limpo || 'sem-titulo';
  return `${prefixo}/${base}-${id.slice(0, 8)}.md`;
}

export function nomeArquivoImagem(midia: Record<string, unknown>): string | null {
  const id = String(midia.id ?? '');
  const caminho = String(midia.caminho_storage ?? '');
  if (!id || !caminho) return null;
  const extensao = /\.([a-z0-9]+)$/i.exec(caminho)?.[1]?.toLowerCase() ?? 'webp';
  return `imagens/${id.slice(0, 8)}.${extensao}`;
}

// midia_id -> 'imagens/<id8>.<ext>' a partir do caminho_storage.
export function mapaImagens(dados: DadosBackup): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const midia of dados['midias'] ?? []) {
    const nome = nomeArquivoImagem(midia);
    const id = String(midia.id ?? '');
    if (nome && id) mapa.set(id, nome);
  }
  return mapa;
}

// Troca cada `midia:UUID` pelo caminho relativo. Referência sem imagem
// visível fica como está (não inventa caminho).
export function trocarMidiaPorCaminho(
  markdown: string,
  mapa: Map<string, string>,
): string {
  return markdown.replace(REFERENCIA_MIDIA, (inteiro, id: string) => {
    return mapa.get(id.toLowerCase()) ?? mapa.get(id) ?? inteiro;
  });
}

export function gerarMarkdowns(dados: DadosBackup): ArquivoMarkdown[] {
  const mapa = mapaImagens(dados);
  const arquivos: ArquivoMarkdown[] = [];

  for (const no of dados['nos_lore'] ?? []) {
    if (no.tipo !== 'documento') continue;
    const titulo = String(no.titulo ?? '');
    const id = String(no.id ?? '');
    const conteudo = String(no.conteudo_md ?? '');
    arquivos.push({
      caminho: nomeArquivoMarkdown(titulo, id, 'documentos'),
      conteudo: `# ${titulo}\n\n${trocarMidiaPorCaminho(conteudo, mapa)}`,
    });
  }

  for (const conhecimento of dados['conhecimentos'] ?? []) {
    const titulo = String(conhecimento.titulo ?? '');
    const id = String(conhecimento.id ?? '');
    const conteudo = String(conhecimento.conteudo_md ?? '');
    arquivos.push({
      caminho: nomeArquivoMarkdown(titulo, id, 'conhecimentos'),
      conteudo: `# ${titulo}\n\n${trocarMidiaPorCaminho(conteudo, mapa)}`,
    });
  }

  return arquivos;
}
