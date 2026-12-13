import { describe, expect, it } from 'vitest';
import {
  detectarComandoImagem,
  dividirSegmentosImagem,
  extrairIdsMidia,
  inserirImagemNoTexto,
  montarImagemMarkdown,
  sanitizarLegenda,
  substituirComandoImagem,
  substituirLegendaImagem,
} from './textoImagem';

describe('montarImagemMarkdown', () => {
  it('gera a referência interna sem URL', () => {
    expect(montarImagemMarkdown('Portões de Vastmoor', '7c1e4a92-1234')).toBe(
      '![Portões de Vastmoor](midia:7c1e4a92-1234)',
    );
  });
});

describe('sanitizarLegenda', () => {
  it('remove colchetes e quebras de linha', () => {
    expect(sanitizarLegenda('  legenda [um]\ndois  ')).toBe('legenda um dois');
  });
});

describe('detectarComandoImagem', () => {
  it('reconhece /imagem sem busca', () => {
    const texto = 'Antes\n/imagem';
    expect(detectarComandoImagem(texto, texto.length)).toEqual({
      inicio: 6,
      fim: 13,
      busca: '',
      etiqueta: null,
      nome: null,
    });
  });

  it('reconhece /imagem com palavras de busca', () => {
    const texto = 'texto /imagem cidade antiga';
    const cursor = texto.length;
    expect(detectarComandoImagem(texto, cursor)).toEqual({
      inicio: 6,
      fim: cursor,
      busca: 'cidade antiga',
      etiqueta: null,
      nome: null,
    });
  });

  it('reconhece /imagem/etiqueta/nome como filtro por campo', () => {
    const texto = '/imagem/cidade/mapa antigo';
    const cursor = texto.indexOf('mapa antigo') + 'mapa antigo'.length;
    expect(detectarComandoImagem(texto, cursor)).toEqual({
      inicio: 0,
      fim: cursor,
      busca: '',
      etiqueta: 'cidade',
      nome: 'mapa antigo',
    });
  });

  it('aceita filtro só por etiqueta ou só por nome', () => {
    expect(detectarComandoImagem('/imagem/cidade/', 15)).toMatchObject({
      etiqueta: 'cidade',
      nome: '',
    });
    expect(detectarComandoImagem('/imagem//mapa', 13)).toMatchObject({
      etiqueta: '',
      nome: 'mapa',
    });
  });

  it('ignora comando incompleto e outros comandos', () => {
    expect(detectarComandoImagem('/imag', 5)).toBeNull();
    expect(detectarComandoImagem('/imagemx cidade', 15)).toBeNull();
    expect(detectarComandoImagem('/lore cidade', 12)).toBeNull();
  });

  it('só considera o texto até o cursor', () => {
    const texto = '/imagem cidade';
    expect(detectarComandoImagem(texto, 8)?.busca).toBe('');
  });
});

describe('inserirImagemNoTexto', () => {
  it('insere em linha própria no fim do texto', () => {
    const resultado = inserirImagemNoTexto('Antes', 5, 'Mapa', 'abc-123');
    expect(resultado.texto).toBe('Antes\n![Mapa](midia:abc-123)');
    expect(resultado.cursor).toBe(resultado.texto.length);
  });

  it('não duplica quebras de linha existentes', () => {
    const resultado = inserirImagemNoTexto('Antes\n', 6, 'Mapa', 'abc-123');
    expect(resultado.texto).toBe('Antes\n![Mapa](midia:abc-123)');
  });

  it('separa a imagem do texto que viria depois na mesma linha', () => {
    const resultado = inserirImagemNoTexto('abcd', 2, 'Mapa', 'abc-123');
    expect(resultado.texto).toBe('ab\n![Mapa](midia:abc-123)\ncd');
  });
});

describe('substituirComandoImagem', () => {
  it('troca o comando pela imagem mantendo o texto ao redor', () => {
    const texto = 'Início\n/imagem cidade\nFim';
    const comando = detectarComandoImagem(texto, texto.indexOf('cidade') + 'cidade'.length);
    expect(comando).not.toBeNull();
    const resultado = substituirComandoImagem(texto, comando!, 'Cidade', 'id-1');
    expect(resultado.texto).toBe('Início\n![Cidade](midia:id-1)\nFim');
  });
});

describe('extrairIdsMidia e dividirSegmentosImagem', () => {
  it('extrai ids únicos na ordem', () => {
    const texto = '![a](midia:1) texto ![b](midia:2) ![c](midia:1)';
    expect(extrairIdsMidia(texto)).toEqual(['1', '2']);
  });

  it('divide texto e imagens com o índice da ocorrência', () => {
    const segmentos = dividirSegmentosImagem('um ![A](midia:1) dois ![B](midia:2) tres');
    expect(segmentos).toEqual([
      { tipo: 'texto', texto: 'um ' },
      { tipo: 'imagem', indice: 0, midiaId: '1', legenda: 'A' },
      { tipo: 'texto', texto: ' dois ' },
      { tipo: 'imagem', indice: 1, midiaId: '2', legenda: 'B' },
      { tipo: 'texto', texto: ' tres' },
    ]);
  });
});

describe('substituirLegendaImagem', () => {
  it('troca só a legenda da ocorrência indicada', () => {
    const texto = '![A](midia:1) e ![B](midia:2)';
    expect(substituirLegendaImagem(texto, 1, 'Nova [legenda]')).toBe(
      '![A](midia:1) e ![Nova legenda](midia:2)',
    );
  });

  it('não altera o texto quando o índice não existe', () => {
    const texto = '![A](midia:1)';
    expect(substituirLegendaImagem(texto, 5, 'X')).toBe(texto);
  });
});
