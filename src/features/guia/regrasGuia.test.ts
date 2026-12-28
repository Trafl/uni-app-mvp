import { describe, expect, it } from 'vitest';
import type { GuiaSessao } from './guias';
import {
  calcularLembrete,
  camposDoGuia,
  camposMudaram,
  conferirCampos,
  dataNaLista,
  estadoAviso,
  estadoLembrete,
  filtrarGuias,
  lembreteNaConfirmacao,
  lerTempoLembrete,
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
  lembrete_horas: 6,
  lembrete_sai_em: null,
  lembrete_em: null,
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

describe('lembrete antes da sessão', () => {
  it('aceita horas inteiras de 1 a 72', () => {
    expect(['1', ' 6 ', '72', '06'].map(lerTempoLembrete)).toEqual([1, 6, 72, 6]);
    for (const recusado of ['', '0', '73', '6.5', '6,5', '-1', '1e1', 'seis']) {
      expect(lerTempoLembrete(recusado), recusado).toBeNull();
    }
  });

  it('conta as horas em Brasília, inclusive na virada do dia', () => {
    expect(calcularLembrete(guia(), ANTES)).toBe('2026-12-26T17:00:00.000Z');
    const madrugada = guia({ data: '2027-01-01', hora: '01:00' });
    expect(calcularLembrete(madrugada, ANTES)).toBe('2026-12-31T22:00:00.000Z');
    expect(estadoLembrete(madrugada, ANTES).frase).toBe('Com o aviso ligado, o lembrete sai quinta, 31/12, às 19h.');
    // Na hora exata já não dá tempo.
    expect(calcularLembrete(guia(), Date.parse('2026-12-26T17:00:00Z'))).toBeNull();
    expect(calcularLembrete(guia({ hora: null }), ANTES)).toBeNull();
  });

  it('só mostra o campo com data, hora e sessão no futuro', () => {
    expect(estadoLembrete(guia({ data: null, hora: null }), ANTES)).toEqual({ campo: false, frase: '' });
    expect(estadoLembrete(guia({ hora: null }), ANTES).campo).toBe(false);
    expect(estadoLembrete(guia({ ...AVISADO, lembrete_em: '2026-12-26T17:00:00Z' }), DEPOIS)).toEqual({ campo: false, frase: '' });
    expect(estadoLembrete(guia(), ANTES).campo).toBe(true);
  });

  it('diz quando sai, que não há tempo ou que já saiu', () => {
    const marcado = guia({ ...AVISADO, lembrete_sai_em: '2026-12-26T17:00:00+00:00' });
    expect(estadoLembrete(marcado, ANTES)).toEqual({ campo: true, frase: 'O lembrete sai sábado, 26/12, às 14h.' });
    expect(estadoLembrete(guia(AVISADO), ANTES).frase).toBe('Sem lembrete: a sessão começa em menos de 6 horas.');
    const naUltimaHora = Date.parse('2026-12-26T22:30:00Z');
    expect(estadoLembrete(guia({ lembrete_horas: 1 }), naUltimaHora).frase).toBe(
      'Sem lembrete: a sessão começa em menos de 1 hora.',
    );
    expect(estadoLembrete({ ...marcado, lembrete_em: '2026-12-26T17:15:02.123+00:00' }, naUltimaHora)).toEqual({
      campo: false,
      frase: 'O lembrete saiu sábado, 26/12, às 14h15.',
    });
  });

  it('aparece na confirmação do aviso', () => {
    expect(lembreteNaConfirmacao(guia(), ANTES)).toBe('Lembrete automático: sábado, 26/12, às 14h (6 horas antes).');
    expect(lembreteNaConfirmacao(guia({ lembrete_horas: 72 }), ANTES)).toBe(
      'Sem lembrete: a sessão começa em menos de 72 horas.',
    );
  });
});
