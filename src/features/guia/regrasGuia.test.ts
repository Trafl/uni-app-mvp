import { describe, expect, it } from 'vitest';
import type { GuiaSessao } from './guias';
import {
  camposDoGuia,
  camposMudaram,
  conferirCampos,
  dataNaLista,
  estadoAviso,
  filtrarGuias,
  ordenarGuias,
} from './regrasGuia';

const guia = (mudancas: Partial<GuiaSessao> = {}): GuiaSessao => ({
  id: 'g',
  titulo: 'A queda da torre',
  data: '2026-12-26',
  hora: '20:00',
  criado_em: '2026-12-01T00:00:00Z',
  aviso_em: null,
  aviso_mudanca_em: null,
  aviso_data: null,
  aviso_hora: null,
  ...mudancas,
});
const ANTES = Date.parse('2026-12-24T21:30:00Z');
const DEPOIS = Date.parse('2026-12-26T23:00:00Z');
const AVISADO = { aviso_em: '2026-12-24T21:00:00Z', aviso_data: '2026-12-26', aviso_hora: '20:00' };

describe('formulário do guia', () => {
  it('aceita guia sem data, e a hora só com a data', () => {
    expect(conferirCampos({ titulo: 'Ideias', data: '', hora: '' })).toBeNull();
    expect(conferirCampos({ titulo: 'Ideias', data: '2026-12-26', hora: '' })).toBeNull();
    expect(conferirCampos({ titulo: 'Ideias', data: '', hora: '20:00' })?.campo).toBe('data');
    expect(conferirCampos({ titulo: '  ', data: '', hora: '' })?.campo).toBe('titulo');
  });

  it('sabe se há mudança por salvar', () => {
    const semData = guia({ data: null, hora: null });
    expect(camposMudaram(camposDoGuia(semData), semData)).toBe(false);
    expect(camposMudaram({ ...camposDoGuia(guia()), hora: '19:00' }, guia())).toBe(true);
  });
});

describe('lista de guias', () => {
  it('ordena pela data e pela hora, com os sem data no fim', () => {
    const lista = [
      guia({ id: 'ideia-velha', data: null, hora: null }),
      guia({ id: 'cedo', hora: '14:00' }),
      guia({ id: 'sem-hora', hora: null }),
      guia({ id: 'ideia-nova', data: null, hora: null, criado_em: '2026-12-02T00:00:00Z' }),
      guia({ id: 'noite' }),
      guia({ id: 'antigo', data: '2026-01-10' }),
    ];
    expect(ordenarGuias(lista).map((g) => g.id)).toEqual([
      'noite', 'cedo', 'sem-hora', 'antigo', 'ideia-nova', 'ideia-velha',
    ]);
  });

  it('busca sem diferenciar acento e mostra a data com a hora', () => {
    expect(filtrarGuias([guia({ titulo: 'Névoa' })], 'nevoa')).toHaveLength(1);
    expect(dataNaLista(guia())).toBe('26/12/2026, às 20h');
    expect(dataNaLista(guia({ hora: null }))).toBe('26/12/2026');
    expect(dataNaLista(guia({ data: null, hora: null }))).toBe('');
  });
});

describe('chave de avisar os jogadores', () => {
  it('só pode ser ligada com tudo salvo, data, hora e sessão no futuro', () => {
    expect(estadoAviso(guia(), false, ANTES)).toMatchObject({ ligada: false, parada: false });
    expect(estadoAviso(guia(), true, ANTES)).toMatchObject({ parada: true, ajuda: 'Salve as mudanças para poder avisar.' });
    expect(estadoAviso(guia({ hora: null }), false, ANTES)).toMatchObject({
      parada: true,
      ajuda: 'Para avisar, preencha a data e a hora e salve.',
    });
    expect(estadoAviso(guia(), false, DEPOIS)).toMatchObject({ parada: true, ajuda: 'Esta sessão já passou.' });
  });

  it('avisada: pode desligar, e percebe a mudança de data ou de hora', () => {
    expect(estadoAviso(guia(AVISADO), false, ANTES)).toMatchObject({ ligada: true, parada: false, mudou: false });
    expect(estadoAviso(guia({ ...AVISADO, hora: '19:00' }), false, ANTES).mudou).toBe(true);
    expect(estadoAviso(guia({ ...AVISADO, data: '2026-12-27' }), false, ANTES).mudou).toBe(true);
    expect(estadoAviso(guia({ ...AVISADO, hora: '19:00' }), false, DEPOIS)).toMatchObject({
      ligada: true,
      parada: true,
      mudou: false,
    });
  });
});
