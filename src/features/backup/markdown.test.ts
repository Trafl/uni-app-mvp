import { describe, expect, it } from 'vitest';
import {
  gerarMarkdowns,
  mapaImagens,
  nomeArquivoImagem,
  nomeArquivoMarkdown,
  trocarMidiaPorCaminho,
} from './markdown';
import type { DadosBackup } from './dados';

const MIDIA_ID = '12345678-1234-1234-1234-123456789abc';

describe('nomeArquivoMarkdown', () => {
  it('troca caracteres proibidos e acentos, e sufixa o id', () => {
    const nome = nomeArquivoMarkdown('Rei: "O Retorno"?', MIDIA_ID, 'documentos');
    expect(nome).toBe('documentos/Rei O Retorno-12345678.md');
  });

  it('usa sem-titulo quando vazio e limita o tamanho', () => {
    expect(nomeArquivoMarkdown('   ', MIDIA_ID, 'conhecimentos')).toBe(
      'conhecimentos/sem-titulo-12345678.md',
    );
    const longo = nomeArquivoMarkdown('x'.repeat(200), MIDIA_ID, 'documentos');
    expect(longo.length).toBeLessThan(110);
  });
});

describe('mapaImagens e nomeArquivoImagem', () => {
  it('deriva imagens/<id8>.<ext> do caminho_storage', () => {
    const dados: DadosBackup = {
      midias: [
        {
          id: MIDIA_ID,
          caminho_storage: 'midias/abc/def.webp',
          bucket_id: 'imagens',
        },
      ],
    };
    expect(nomeArquivoImagem(dados['midias'][0])).toBe('imagens/12345678.webp');
    expect(mapaImagens(dados).get(MIDIA_ID)).toBe('imagens/12345678.webp');
  });

  it('ignora mídia sem id ou caminho', () => {
    expect(nomeArquivoImagem({ id: MIDIA_ID })).toBeNull();
    expect(nomeArquivoImagem({ caminho_storage: 'x/y.png' })).toBeNull();
  });
});

describe('trocarMidiaPorCaminho', () => {
  it('substitui midia:ID pelo caminho relativo', () => {
    const mapa = new Map([[MIDIA_ID, 'imagens/12345678.webp']]);
    const saida = trocarMidiaPorCaminho(
      `antes ![img](midia:${MIDIA_ID}) depois`,
      mapa,
    );
    expect(saida).toBe('antes ![img](imagens/12345678.webp) depois');
  });

  it('mantém referência sem imagem visível', () => {
    const mapa = new Map<string, string>();
    const md = `![img](midia:${MIDIA_ID})`;
    expect(trocarMidiaPorCaminho(md, mapa)).toBe(md);
  });
});

describe('gerarMarkdowns', () => {
  it('gera .md para documentos da lore e conhecimentos, não para pastas', () => {
    const dados: DadosBackup = {
      midias: [
        { id: MIDIA_ID, caminho_storage: 'a/b.webp', bucket_id: 'imagens' },
      ],
      nos_lore: [
        {
          id: 'aaaaaaaa-1111-1111-1111-111111111111',
          tipo: 'documento',
          titulo: 'Crônica',
          conteudo_md: `Texto ![x](midia:${MIDIA_ID})`,
        },
        {
          id: 'bbbbbbbb-2222-2222-2222-222222222222',
          tipo: 'pasta',
          titulo: 'Pasta',
          conteudo_md: '',
        },
      ],
      conhecimentos: [
        {
          id: 'cccccccc-3333-3333-3333-333333333333',
          titulo: 'Runas',
          conteudo_md: 'Segredo',
        },
      ],
    };
    const arquivos = gerarMarkdowns(dados);
    expect(arquivos).toHaveLength(2);
    const doc = arquivos.find((a) => a.caminho.startsWith('documentos/'));
    expect(doc?.caminho).toBe('documentos/Cronica-aaaaaaaa.md');
    expect(doc?.conteudo).toContain('# Crônica');
    expect(doc?.conteudo).toContain('imagens/12345678.webp');
    expect(doc?.conteudo).not.toContain('midia:');
    const conc = arquivos.find((a) => a.caminho.startsWith('conhecimentos/'));
    expect(conc?.caminho).toBe('conhecimentos/Runas-cccccccc.md');
  });
});
