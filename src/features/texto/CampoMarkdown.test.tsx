import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CampoMarkdown, modoInicial } from './CampoMarkdown';

function campo(valor: string, extras: { dica?: string; nome?: string } = {}) {
  return renderToStaticMarkup(
    <CampoMarkdown id="descricao" valor={valor} rotulo="Descrição" visualizacao={<p>Texto lido</p>} {...extras}>
      {(ligacao) => <textarea {...ligacao} value={valor} readOnly />}
    </CampoMarkdown>,
  );
}

describe('CampoMarkdown', () => {
  it('abre para ler quando tem texto e para escrever quando está vazio', () => {
    expect(modoInicial('**Leve**')).toBe('visualizar');
    expect(modoInicial('')).toBe('editar');
    expect(modoInicial(' \n ')).toBe('editar');
  });

  it('com texto, mostra só a visualização', () => {
    const html = campo('**Leve**');
    expect(html).toContain('aria-pressed="false">Editar<');
    expect(html).toContain('aria-pressed="true">Visualizar<');
    expect(html).toContain('<div class="campo-md__edicao" hidden="">');
    expect(html).toContain('Texto lido');
  });

  it('vazio, mostra só a escrita', () => {
    const html = campo('');
    expect(html).toContain('aria-pressed="true">Editar<');
    expect(html).toContain('aria-pressed="false">Visualizar<');
    expect(html).toContain('<div class="campo-md__edicao">');
    expect(html).not.toContain('campo-md__visualizacao');
    expect(html).not.toContain('Texto lido');
  });

  it('liga o rótulo, a dica e o nome do campo para o leitor de tela', () => {
    const html = campo('', { dica: 'Aceita markdown.', nome: 'Descrição de Adaga' });
    expect(html).toContain('for="descricao"');
    expect(html).toContain('<textarea id="descricao" aria-describedby="descricao-dica"');
    expect(html).toContain('<p id="descricao-dica"');
    expect(html).toContain('role="group" aria-label="Modo: Descrição de Adaga"');
    expect(campo('')).not.toContain('aria-describedby');
  });

  it('os dois botões não enviam o formulário em volta', () => {
    expect(campo('').match(/<button type="button"/g)).toHaveLength(2);
  });
});
