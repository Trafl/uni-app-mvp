import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VisaoEditorTextos } from './EditorTextos';
import {
  criarTextosFichaVazios,
  mapearTextosFicha,
  type TextosFicha,
} from './textosPersonagem';

describe('textos da ficha', () => {
  it('preenche blocos ausentes e preserva os textos carregados', () => {
    const textos = mapearTextosFicha([
      {
        tipo: 'maestrias',
        texto_md: 'Mãos Relâmpago',
        visivel_ao_jogador: false,
      },
      {
        tipo: 'pericias',
        texto_md: 'Escalada',
        visivel_ao_jogador: true,
      },
    ]);

    expect(textos).toEqual({
      anotacoes: { texto_md: '', visivel_ao_jogador: false },
      maestrias: { texto_md: 'Mãos Relâmpago', visivel_ao_jogador: false },
      pericias: { texto_md: 'Escalada', visivel_ao_jogador: true },
    });
  });

  it('exibe os três editores e mantém anotações no fim da ficha', () => {
    const textos: TextosFicha = criarTextosFichaVazios();
    const html = renderToStaticMarkup(
      <VisaoEditorTextos
        textos={textos}
        email="jogador@exemplo.com"
        papel="jogador"
        carregando={false}
        erroCarregamento={null}
        erroSalvamento={null}
        salvando={null}
        ultimoSalvo={null}
        onTextoChange={() => undefined}
        onSalvar={() => undefined}
        onTentarNovamente={() => undefined}
      />,
    );

    expect(html).toContain('Salvar maestrias');
    expect(html).toContain('Salvar perícias');
    expect(html).toContain('Salvar anotações');
    expect(html.indexOf('texto-maestrias')).toBeLessThan(html.indexOf('texto-pericias'));
    expect(html.indexOf('texto-pericias')).toBeLessThan(html.indexOf('texto-anotacoes'));
  });

  it('no painel, não repete o título que a grade já mostra', () => {
    const props = {
      textos: criarTextosFichaVazios(),
      tipos: ['anotacoes'] as const,
      email: 'jogador@exemplo.com',
      papel: 'jogador' as const,
      carregando: false,
      erroCarregamento: null,
      erroSalvamento: null,
      salvando: null,
      ultimoSalvo: null,
      onTextoChange: () => undefined,
      onSalvar: () => undefined,
      onTentarNovamente: () => undefined,
    };
    const noPainel = renderToStaticMarkup(<VisaoEditorTextos {...props} mostrarTitulo={false} />);
    expect(noPainel).not.toContain('<h3>Textos</h3>');
    expect(noPainel).not.toContain('<h4>Anotações</h4>');
    expect(noPainel).toContain('aria-label="Anotações"');
    expect(noPainel).toContain('Salvar anotações');

    const foraDoPainel = renderToStaticMarkup(<VisaoEditorTextos {...props} />);
    expect(foraDoPainel).toContain('<h3>Textos</h3>');
    expect(foraDoPainel).toContain('<h4>Anotações</h4>');
  });

  it('mostra erro de carregamento com Tentar de novo', () => {
    const html = renderToStaticMarkup(
      <VisaoEditorTextos
        textos={criarTextosFichaVazios()}
        email="jogador@exemplo.com"
        papel="jogador"
        carregando={false}
        erroCarregamento="falhou"
        erroSalvamento={null}
        salvando={null}
        ultimoSalvo={null}
        onTextoChange={() => undefined}
        onSalvar={() => undefined}
        onTentarNovamente={() => undefined}
      />,
    );
    expect(html).toContain('Não foi possível carregar os textos: falhou');
    expect(html).toContain('Tentar de novo');
    expect(html).toContain('role="alert"');
  });

  it('recusa linhas com tipo de texto fora do schema', () => {
    expect(() =>
      mapearTextosFicha([
        {
          tipo: 'notas_mestre',
          texto_md: 'Restrito',
          visivel_ao_jogador: false,
        },
      ]),
    ).toThrow('Tipo de texto de ficha inválido: notas_mestre');
  });
});
