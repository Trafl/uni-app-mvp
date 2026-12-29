import { describe, expect, it } from 'vitest';
import { lerMensagemRecebida, type MensagemChat } from './chat';
import { comecoDaMensagem, montarConversa, rotuloDoDia } from './conversa';

const AGORA = new Date(2026, 11, 24, 20, 30);

function msg(id: string, autor: string, em: Date, extra: Partial<MensagemChat> = {}): MensagemChat {
  return { id, autor, nome: autor, morto: false, texto: id, em: em.toISOString(), ...extra };
}

describe('montarConversa', () => {
  it('separa os dias com Hoje, Ontem e a data', () => {
    const itens = montarConversa(
      [
        msg('a', 'lyra', new Date(2026, 11, 22, 21, 5)),
        msg('b', 'lyra', new Date(2026, 11, 23, 19, 30)),
        msg('c', 'lyra', new Date(2026, 11, 24, 20, 2)),
      ],
      new Set(),
      AGORA,
    );
    expect(itens.flatMap((item) => (item.tipo === 'dia' ? [item.rotulo] : []))).toEqual([
      'Terça, 22/12',
      'Ontem',
      'Hoje',
    ]);
  });

  it('o sábado não leva "-feira" e a virada do dia conta pelo calendário', () => {
    expect(rotuloDoDia(new Date(2026, 11, 26, 12), new Date(2026, 11, 28, 12))).toBe('Sábado, 26/12');
    expect(rotuloDoDia(new Date(2026, 11, 23, 23, 59), new Date(2026, 11, 24, 0, 1))).toBe('Ontem');
  });

  it('junta as seguidas da mesma pessoa até 5 minutos, e não de outra pessoa nem de outro dia', () => {
    const itens = montarConversa(
      [
        msg('1', 'dorn', new Date(2026, 11, 24, 19, 30)),
        msg('2', 'dorn', new Date(2026, 11, 24, 19, 35)),
        msg('3', 'dorn', new Date(2026, 11, 24, 19, 40, 1)),
        msg('4', 'sela', new Date(2026, 11, 24, 19, 41)),
        msg('5', 'dorn', new Date(2026, 11, 24, 19, 42)),
        msg('6', 'dorn', new Date(2026, 11, 24, 23, 59)),
        msg('7', 'dorn', new Date(2026, 11, 25, 0, 1)),
      ],
      new Set(),
      AGORA,
    );
    const segue = itens.flatMap((item) => (item.tipo === 'mensagem' && item.segue ? [item.chave] : []));
    expect(segue).toEqual(['2']);
  });

  it('é própria a mensagem de qualquer PC da pessoa, vivo ou morto', () => {
    const itens = montarConversa(
      [msg('1', 'pc-antigo', AGORA), msg('2', 'pc-novo', AGORA), msg('3', 'mestre', AGORA)],
      new Set(['pc-antigo', 'pc-novo']),
      AGORA,
    );
    const proprias = itens.flatMap((item) => (item.tipo === 'mensagem' && item.propria ? [item.chave] : []));
    expect(proprias).toEqual(['1', '2']);
  });
});

describe('comecoDaMensagem', () => {
  it('corta só o que passa de 90 letras', () => {
    expect(comecoDaMensagem('Cheguei.')).toBe('Cheguei.');
    expect(comecoDaMensagem('a'.repeat(120))).toBe(`${'a'.repeat(90)}…`);
  });
});

describe('lerMensagemRecebida', () => {
  const valida = { id: '1', autor: 'pc', nome: 'Lyra', morto: false, texto: 'Oi', em: '2026-12-24T20:00:00.000Z' };
  const agora = new Date('2026-12-24T20:30:00.000Z');

  it('recusa a mensagem do app antigo, que só tem o e-mail', () => {
    expect(lerMensagemRecebida({ id: '1', de: 'a@exemplo.com', texto: 'Oi', em: valida.em }, agora)).toBeNull();
    expect(lerMensagemRecebida(undefined, agora)).toBeNull();
  });

  it('não repassa campos a mais, como um e-mail', () => {
    expect(lerMensagemRecebida({ ...valida, de: 'a@exemplo.com' }, agora)).toEqual(valida);
  });

  it('a marca do mestre sempre aparece como "Mestre"', () => {
    expect(lerMensagemRecebida({ ...valida, autor: 'mestre', nome: 'Outro' }, agora)?.nome).toBe('Mestre');
  });

  it('data no futuro ou inválida vira a hora de chegada', () => {
    expect(lerMensagemRecebida({ ...valida, em: '2030-01-01T00:00:00.000Z' }, agora)?.em).toBe(agora.toISOString());
    expect(lerMensagemRecebida({ ...valida, em: 'ontem' }, agora)?.em).toBe(agora.toISOString());
  });
});
