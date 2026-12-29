import { describe, expect, it } from 'vitest';
import {
  avisoApagar,
  BANCOS,
  buscarTudo,
  filtrarImagensMestre,
  formatarTamanhoImagem,
  medirEspaco,
  rotuloUso,
  textoUsos,
  type ImagemMestre,
} from './bibliotecaMestre';

const MB = 1024 * 1024;
const [IMAGENS, DADOS] = BANCOS;

describe('medirEspaco', () => {
  it('mostra o usado, o livre e o total de cada banco', () => {
    expect(medirEspaco(14.2 * MB, DADOS)).toMatchObject({
      nivel: 'normal',
      livre: '485,8 MB livres',
      uso: '14,2 MB usados de 500 MB (2%)',
    });
    expect(medirEspaco(MB, IMAGENS)).toMatchObject({
      livre: '1.023 MB livres',
      uso: '1 MB usados de 1 GB (menos de 1%)',
    });
  });

  it('muda de nível em 80% e em 95%', () => {
    const nivel = (mb: number) => medirEspaco(mb * MB, DADOS).nivel;
    expect([399.9, 400, 474.9, 475].map(nivel)).toEqual(['normal', 'aviso', 'aviso', 'cheio']);
    // O número não diz 80% antes da hora.
    expect(medirEspaco(399.9 * MB, DADOS).uso).toContain('(79%)');
  });

  it('acima do limite, não passa de 100% nem fica negativo', () => {
    expect(medirEspaco(600 * MB, DADOS)).toMatchObject({ percentual: 100, livre: '0 MB livres' });
  });
});

function imagem(nome: string, extra: Partial<ImagemMestre> = {}): ImagemMestre {
  return {
    id: nome,
    bucket_id: 'midias',
    caminho_storage: `midias/${nome}`,
    caminho_miniatura: null,
    largura: 10,
    altura: 10,
    bytes: 1000,
    nome,
    etiquetas: ['mapa'],
    tipo: 'ilustracao',
    pixel_art_compartilhada: false,
    enviado_por: null,
    enviado_em: '2026-12-01T00:00:00Z',
    usos: [],
    ...extra,
  };
}

const uso = (nome: string) => ({ origem: 'item', nome, dono: null });

describe('filtrarImagensMestre', () => {
  const imagens = [
    imagem('Poção', { bytes: 200, tipo: 'pixel_art', usos: [uso('a'), uso('b')], enviado_em: '2026-12-03T00:00:00Z' }),
    imagem('Torre', { bytes: 9000, etiquetas: ['cidade'], enviado_em: '2026-12-02T00:00:00Z' }),
    imagem('Lia', { bytes: 500, tipo: 'retrato', usos: [uso('a')], enviado_em: '2026-12-04T00:00:00Z' }),
  ];
  const filtros = { busca: '', tipo: 'todos', uso: 'todas', ordem: 'recentes' } as const;
  const nomes = (mudanca: Partial<Parameters<typeof filtrarImagensMestre>[1]>) =>
    filtrarImagensMestre(imagens, { ...filtros, ...mudanca }).map(({ nome }) => nome);

  it('ordena por recentes, maiores e mais usadas', () => {
    expect(nomes({})).toEqual(['Lia', 'Poção', 'Torre']);
    expect(nomes({ ordem: 'maiores' })).toEqual(['Torre', 'Lia', 'Poção']);
    expect(nomes({ ordem: 'mais_usadas' })).toEqual(['Poção', 'Lia', 'Torre']);
  });

  it('filtra por uso, tipo, nome e etiqueta', () => {
    expect(nomes({ uso: 'sem_uso' })).toEqual(['Torre']);
    expect(nomes({ uso: 'em_uso' })).toEqual(['Lia', 'Poção']);
    expect(nomes({ tipo: 'retrato' })).toEqual(['Lia']);
    expect(nomes({ busca: 'pocao' })).toEqual(['Poção']);
    expect(nomes({ busca: 'cidade' })).toEqual(['Torre']);
    expect(nomes({ busca: 'cidade', uso: 'em_uso' })).toEqual([]);
  });
});

describe('buscarTudo', () => {
  it('pede páginas até acabar', async () => {
    const pedidos: [number, number][] = [];
    const linhas = await buscarTudo(async (de, ate) => {
      pedidos.push([de, ate]);
      return { data: Array.from({ length: Math.max(0, Math.min(2300, ate + 1) - de) }, (_, i) => de + i), error: null };
    });
    expect(linhas).toHaveLength(2300);
    expect(new Set(linhas).size).toBe(2300);
    expect(pedidos).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('repassa a falha', async () => {
    await expect(buscarTudo(async () => ({ data: null, error: new Error('sem rede') }))).rejects.toThrow('sem rede');
  });
});

describe('textos', () => {
  it('tamanho', () => {
    expect([68, 412 * 1024, 1.2 * MB].map(formatarTamanhoImagem)).toEqual(['0,1 KB', '412 KB', '1,2 MB']);
  });

  it('quantos lugares usam e o que acontece ao apagar', () => {
    expect([0, 1, 3].map(textoUsos)).toEqual(['Sem uso', 'Usada em 1 lugar', 'Usada em 3 lugares']);
    expect(avisoApagar(1)).toBe('O lugar que a usa fica sem imagem.');
    expect(avisoApagar(3)).toBe('Os 3 lugares que a usam ficam sem imagem.');
  });

  it('nome de cada lugar', () => {
    expect(rotuloUso({ origem: 'retrato', nome: 'Lia', dono: null })).toBe('Ficha de Lia (retrato)');
    expect(rotuloUso({ origem: 'conhecimento', nome: 'Runas', dono: 'Lia' })).toBe('Conhecimento de Lia: Runas');
    expect(rotuloUso({ origem: 'guia', nome: 'Sessão 1', dono: null })).toBe('Guia: Sessão 1');
  });
});
