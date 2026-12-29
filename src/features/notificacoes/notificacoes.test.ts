import { describe, expect, it } from 'vitest';
import {
  avisoDeChat,
  avisoDeFamiliar,
  avisoDeLembrete,
  avisoDeSessao,
  hojeEmBrasilia,
  horaCurta,
  instanteDaSessao,
  quandoDaSessao,
  validadeDoLembrete,
} from '../../../supabase/functions/_shared/textosPush';
import { ehAparelhoApple } from './aparelho';
import { abaDoDestino, lerDestino } from './destino';
import { assuntosDoPapel } from './preferencias';
import { carimbo, diaEHora, textoDoCartao } from './sessao';

describe('textos das notificações', () => {
  it('escreve a hora curta, com minutos só quando há', () => {
    expect(horaCurta('20:00')).toBe('20h');
    expect(horaCurta('19:30:00')).toBe('19h30');
    expect(horaCurta('09:05')).toBe('9h05');
    expect(horaCurta('00:00')).toBe('0h');
  });

  it('diz o dia da semana certo, sem escorregar com o fuso', () => {
    expect(quandoDaSessao('2026-12-26', '20:00:00')).toBe('Sábado, 26/12, às 20h');
    expect(quandoDaSessao('2027-01-01', '00:30')).toBe('Sexta, 01/01, às 0h30');
  });

  it('avisa a sessão com o título do guia, a data e a hora, e mais nada', () => {
    const guia = { titulo: 'A queda da torre', data: '2026-12-26', hora: '20:00', conteudo_md: 'segredo' };
    expect(avisoDeSessao(guia, false)).toEqual({
      titulo: 'A queda da torre',
      corpo: 'Sábado, 26/12, às 20h',
      assunto: 'sessao',
      destino: 'ficha',
    });
    expect(avisoDeSessao({ ...guia, data: '2026-12-27', hora: '19:00' }, true).corpo).toBe(
      'Nova data: domingo, 27/12, às 19h',
    );
  });

  it('lembra com "Hoje", "Amanhã" ou o dia, pela data em Brasília', () => {
    const guia = { titulo: 'A queda da torre', data: '2026-12-26', hora: '20:00:00', conteudo_md: 'segredo' };
    const titulo = (agora: string, sessao = guia) => avisoDeLembrete(sessao, new Date(agora)).titulo;
    expect(avisoDeLembrete(guia, new Date('2026-12-26T17:00:00Z'))).toEqual({
      titulo: 'Hoje às 20h',
      corpo: 'A queda da torre',
      assunto: 'lembrete',
      destino: 'ficha',
    });
    // 03h UTC é meia-noite em Brasília.
    expect(titulo('2026-12-26T03:00:00Z')).toBe('Hoje às 20h');
    expect(titulo('2026-12-26T02:59:00Z')).toBe('Amanhã às 20h');
    expect(titulo('2026-12-25T03:00:00Z')).toBe('Amanhã às 20h');
    expect(titulo('2026-12-25T02:59:00Z')).toBe('Sábado, 26/12, às 20h');
    // A sessão de madrugada, na virada do ano.
    const madrugada = { ...guia, data: '2027-01-01', hora: '00:30' };
    expect(titulo('2027-01-01T02:30:00Z', madrugada)).toBe('Amanhã às 0h30');
  });

  it('o lembrete atrasado some quando deixa de valer', () => {
    const sessao = { titulo: 'Torre', data: '2026-12-26', hora: '20:00' };
    const validade = (agora: string) => validadeDoLembrete(sessao, new Date(agora));
    expect(validade('2026-12-26T17:00:00Z')).toBe(6 * 3600);
    expect(validade('2026-12-26T01:00:00Z')).toBe(2 * 3600);
    expect(validade('2026-12-24T23:00:00Z')).toBe(48 * 3600);
    expect(validade('2026-12-26T23:30:00Z')).toBe(0);
  });

  it('diz quem mandou a mensagem no chat', () => {
    expect(avisoDeChat({ mestre: false, nome: 'Lyra' })).toEqual({
      titulo: 'Chat da mesa',
      corpo: 'Nova mensagem de Lyra',
      assunto: 'chat',
      destino: 'chat',
    });
    expect(avisoDeChat({ mestre: true, nome: null }).corpo).toBe('Nova mensagem do Mestre');
    expect(avisoDeChat({ mestre: false, nome: null }).corpo).toBe('Nova mensagem no chat');
  });

  it('avisa o familiar com os dois nomes, e mais nada', () => {
    const vinculo = { familiar: 'Brasa', personagem: 'Trafal', nota: 'segredo' };
    expect(avisoDeFamiliar(vinculo)).toEqual({
      titulo: 'Novo familiar',
      corpo: 'Brasa agora é familiar de Trafal.',
      assunto: 'familiar',
      destino: 'familiares',
    });
  });
});

describe('cartão "Próxima sessão"', () => {
  const sessao = { titulo: 'Torre', data: '2026-12-26', hora: '20:00' };

  it('mostra o dia, acende no dia e some quando ele acaba, em Brasília', () => {
    expect(textoDoCartao(sessao, new Date('2026-12-24T21:30:00Z'))).toEqual({
      quando: 'Sábado, 26/12, às 20h',
      hoje: false,
    });
    // 02:59 UTC do dia 26 ainda é dia 25 em Brasília.
    expect(textoDoCartao(sessao, new Date('2026-12-26T02:59:00Z'))?.hoje).toBe(false);
    expect(textoDoCartao(sessao, new Date('2026-12-26T03:00:00Z'))).toEqual({ quando: 'Hoje, às 20h', hoje: true });
    // Depois da hora, mas ainda no dia.
    expect(textoDoCartao(sessao, new Date('2026-12-27T02:59:00Z'))?.hoje).toBe(true);
    expect(textoDoCartao(sessao, new Date('2026-12-27T03:00:00Z'))).toBeNull();
  });

  it('usa o horário de Brasília em qualquer aparelho', () => {
    expect(hojeEmBrasilia(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12-31');
    expect(new Date(instanteDaSessao('2026-12-26', '20:00')).toISOString()).toBe('2026-12-26T23:00:00.000Z');
    expect(carimbo('2026-12-24T21:30:00Z')).toBe('24/12, às 18h30');
    expect(carimbo('2026-12-25T03:00:00Z')).toBe('25/12, às 0h');
    expect(diaEHora('2026-12-25T02:15:00Z')).toBe('quinta, 24/12, às 23h15');
  });
});

it('só abre as abas conhecidas', () => {
  expect(lerDestino('chat')).toBe('chat');
  expect(lerDestino('ficha')).toBe('ficha');
  expect(lerDestino('familiares')).toBe('familiares');
  expect(lerDestino('https://exemplo.com')).toBeNull();
  expect(lerDestino(undefined)).toBeNull();
});

it('Familiares abre dentro da Ficha', () => {
  expect(abaDoDestino('familiares')).toBe('ficha');
  expect(abaDoDestino('ficha')).toBe('ficha');
  expect(abaDoDestino('chat')).toBe('chat');
});

it('o mestre só configura o chat', () => {
  expect(assuntosDoPapel('mestre').map((a) => a.nome)).toEqual(['Chat']);
  expect(assuntosDoPapel('jogador').map((a) => a.nome)).toEqual([
    'Sessão marcada',
    'Lembrete da sessão',
    'Novo familiar',
    'Chat',
  ]);
});

it('reconhece iPhone e iPad, e não o Mac nem o Android', () => {
  expect(ehAparelhoApple('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
  expect(ehAparelhoApple('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
  expect(ehAparelhoApple('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
  expect(ehAparelhoApple('Mozilla/5.0 (Linux; Android 14)', 5)).toBe(false);
});
