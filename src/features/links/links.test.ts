import { describe, expect, it } from 'vitest';
import {
  buscarNoIndice,
  extrairLinks,
  markdownDoLink,
  montarIndiceLink,
  type AlvoLink,
} from './links';
import type { NoLore } from '../lore/lore';

function no(id: string, titulo: string, pai_id: string | null = null): NoLore {
  return { id, titulo, pai_id, tipo: 'documento' } as NoLore;
}

describe('montarIndiceLink', () => {
  it('gera alvo lore com caminho, personagem e item', () => {
    const nos = [no('n1', 'Planeta'), no('n2', 'Reino', 'n1'), no('n3', 'Doc', 'n2')];
    const indice = montarIndiceLink(
      nos,
      [
        { id: 'p1', nome: 'Trafal', tipo: 'PC' },
        { id: 'p2', nome: 'Morgath', tipo: 'NPC' },
      ],
      [{ id: 'ITM0000001', nome: 'Sabre' }],
    );
    expect(indice).toHaveLength(6);
    const doc = indice.find((a) => a.id === 'n3')!;
    expect(doc.esquema).toBe('lore');
    expect(doc.destinoTipo).toBe('no');
    expect(doc.detalhe).toContain('Planeta > Reino > Doc');
    const pc = indice.find((a) => a.id === 'p1')!;
    expect(pc.detalhe).toBe('PC');
    const item = indice.find((a) => a.id === 'ITM0000001')!;
    expect(item.esquema).toBe('item');
    expect(markdownDoLink(item)).toBe('[Sabre](item:ITM0000001)');
  });
});

describe('buscarNoIndice', () => {
  const indice: AlvoLink[] = [
    { esquema: 'lore', destinoTipo: 'no', id: '1', rotulo: 'Reino de Brenn', detalhe: 'Doc · Planeta > Reino de Brenn' },
    { esquema: 'lore', destinoTipo: 'no', id: '2', rotulo: 'Brenn', detalhe: 'Pasta · Brenn' },
    { esquema: 'personagem', destinoTipo: 'personagem', id: '3', rotulo: 'Morgath', detalhe: 'NPC' },
  ];

  it('filtra por rótulo e por detalhe, sem caso', () => {
    expect(buscarNoIndice(indice, 'brenn').map((a) => a.id)).toEqual(['1', '2']);
    expect(buscarNoIndice(indice, 'planeta').map((a) => a.id)).toEqual(['1']);
    expect(buscarNoIndice(indice, 'morgath').map((a) => a.id)).toEqual(['3']);
  });

  it('vazio devolve os primeiros e limita resultados', () => {
    expect(buscarNoIndice(indice, '', 2)).toHaveLength(2);
  });
});

describe('extrairLinks', () => {
  it('extrai destinos sem repetir', () => {
    const texto = [
      'Ver [o reino](lore:aaa-111) e [outro](lore:bbb-222).',
      'PC [Trafal](personagem:ccc-333), item [Sabre](item:ITM0000001).',
      'De novo [o reino](lore:aaa-111).',
      'Link externo [site](https://x.com) não conta.',
    ].join(' ');
    expect(extrairLinks(texto)).toEqual([
      { destinoTipo: 'no', destinoId: 'aaa-111' },
      { destinoTipo: 'no', destinoId: 'bbb-222' },
      { destinoTipo: 'personagem', destinoId: 'ccc-333' },
      { destinoTipo: 'item', destinoId: 'ITM0000001' },
    ]);
  });

  it('texto sem links devolve vazio', () => {
    expect(extrairLinks('nada aqui')).toEqual([]);
  });
});
