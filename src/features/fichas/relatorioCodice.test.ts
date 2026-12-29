import { describe, expect, it } from 'vitest';
import { relatorioCodice } from '../../../scripts/relatorioCodice';

// O antes e depois que o mestre confere antes da conversão (F17.9).
const atributos = (id: string, valores: Record<string, number>) =>
  Object.entries(valores).map(([codigo, valor]) => ({ personagem_id: id, codigo, valor, dado: '' }));
const sistema = (id: string, campos: Record<string, unknown>) => ({
  personagem_id: id, resets: 1, hp_atual: null, estamina_atual: null, pm_atual: null,
  nivel_energetico: 5, categoria_energia: 'S', bases_codice: false, pm_base: 600, ...campos,
});

const dados = {
  personagens: [
    { id: 't', tipo: 'PC', nome: 'Trafal', ativo: true },
    { id: 'l', tipo: 'PC', nome: 'Luca', ativo: true },
    { id: 'h', tipo: 'NPC', nome: 'Thorne', ativo: true },
    { id: 'v', tipo: 'NPC', nome: 'Varg', ativo: true },
    { id: 'i', tipo: 'PC', nome: 'Icarus', ativo: true },
    { id: 'a', tipo: 'PC', nome: 'Icarus', ativo: false },
  ],
  ficha_sistema: [
    sistema('t', { classe_tipo: 'fisico', nivel: 127, hp_base: 2200, estamina_base: 1480 }),
    sistema('l', { classe_tipo: 'magico', nivel: 113, hp_base: 75, estamina_base: 40 }),
    sistema('h', { classe_tipo: 'magico', nivel: 2, hp_base: 11250, estamina_base: 0 }),
    sistema('v', { classe_tipo: 'magico', nivel: 11, hp_base: 0, estamina_base: 0, hp_atual: 90000 }),
    sistema('i', { classe_tipo: 'fisico', nivel: 1, hp_base: 0, estamina_base: 0 }),
    sistema('a', { classe_tipo: 'fisico', nivel: 1, hp_base: 32000, estamina_base: 0 }),
  ],
  atributos_personagem: [
    ...atributos('t', { FOR: 435, CON: 530, AGI: 603, INT: 124, VON: 181 }),
    ...atributos('l', { FOR: 83, CON: 269, AGI: 586, INT: 795, VON: 366 }),
  ],
  bonus_ficha: [{ personagem_id: 'h', campo: 'pm', valor: 600, nota: 'Diferença da ficha original' }],
};

describe('relatorioCodice', () => {
  const linhas = relatorioCodice(dados).markdown.split('\n');
  const linha = (nome: string) => linhas.find((l) => l.startsWith(`| ${nome} |`))!;

  it('Trafal e Luca fecham com a tabela do plano', () => {
    expect(linha('Trafal')).toContain(
      '| 60.700 | 8.280 → **5.340** | 305 → **120** | 326 kg | 24,1 m/s → **24,0 m/s** | 15,9% → **2,5%** | 6,1% → **0,5%** | PM no teto (nível energético 0, categoria C); excedente 185, +30% |',
    );
    expect(linha('Luca')).toContain(
      '| 21.650 | 5.020 → **2.952** | 1.609 → **2.209** | 62 kg | 23,4 m/s → **20,0 m/s** | 8,1% → **1,0%** | 23,2% → **2,5%** | — |',
    );
  });

  it('ficha com a base pronta não soma o ciclo de novo, e o bônus da base sai', () => {
    // 11.250 + 75 + 1.000; o PM continua 604 porque a base ocupa o lugar do bônus.
    expect(linha('Thorne')).toContain('| 23.500 → **12.325** | 540 → **800** | 604 |');
    expect(linha('Thorne')).toContain('a Vida muda');
  });

  it('segue as respostas do mestre: Vida do NPC mantida e o Icarus com a mesma base nas duas fichas', () => {
    expect(linha('Varg')).toContain('→ **90.000**');
    expect(linhas.filter((l) => l.startsWith('| Icarus |')).map((l) => l.includes('**33.000**'))).toEqual([true, true]);
  });
});
