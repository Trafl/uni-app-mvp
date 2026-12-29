import { describe, expect, it } from 'vitest';
import { extrairJson, validarFichaImportada } from './importacaoFicha';

const base = { formato: 'unipolaris-ficha', versao: 1, tipo: 'NPC', nome: 'Vigia' };
const texto = (extra: Record<string, unknown> = {}) => JSON.stringify({ ...base, ...extra });

function erros(t: string) {
  const r = validarFichaImportada(t);
  if (r.ok) throw new Error('esperava erro');
  return r.erros;
}

describe('extrairJson', () => {
  it('tira a cerca ```json da IA', () => {
    expect(extrairJson('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(extrairJson('  ```\n{"a":1}\n```  ')).toBe('{"a":1}');
    expect(extrairJson('{"a":1}')).toBe('{"a":1}');
  });
});

describe('validarFichaImportada', () => {
  it('aceita NPC mínimo e monta o resumo', () => {
    const r = validarFichaImportada(texto({ nome: '  Vigia  ' }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.resumo).toMatchObject({ tipo: 'NPC', nome: 'Vigia', donoEmail: null });
    expect(r.ficha.nome).toBe('Vigia');
  });

  it('aceita a base de PM e a marca do efeito, só em CON', () => {
    const com = (alvo: string) => texto({
      sistema: { classe_tipo: 'magico', pm_base: 600 },
      itens: [{ nome: 'Anel', categoria: 'equipamento', efeitos: [{ alvo, tipo: 'fixo', valor: 10, conta_recursos: true }] }],
    });
    expect(validarFichaImportada(com('CON')).ok).toBe(true);
    expect(erros(com('FOR'))[0]).toContain('"conta_recursos" só vale com "alvo": "CON"');
    expect(erros(texto({ sistema: { pm_base: -1 } }))[0]).toContain('pm_base');
  });

  it('aceita ficha completa colada com cerca de código', () => {
    const completo = {
      ...base,
      sistema: { classe_tipo: 'magico', faccao: 'lunar', raca: 'Humano', nivel: 12, resets: 1, hp_atual: null, categoria_energia: 'C' },
      atributos: { INT: { valor: 340, dado: 'D10', principal: true }, FOR: { valor: -5 } },
      bonus: [{ campo: 'pm', valor: 50, nota: 'Lente' }],
      maestrias: [{ nome: 'Olhar', atributo: 'INT', tipo: 'aprendizado', raridade: 'rara', nivel: 2, pontos: 150 }],
      pericias: [{ nome: 'Navegação', nivel: null, atributo: '' }],
      caminhos: [{ caminho: 'vibracao', nivel_dominio: 2 }],
      cabecalho: [{ chave: 'Idade', valor: '54' }],
      secoes: [{ nome: 'Selos', entradas: [{ titulo: 'Maré', campos: [{ chave: 'Grau', valor: 'II' }] }] }],
      anotacoes: { texto_md: 'Nota' },
      notas_mestre: 'Segredo',
      itens: [{ nome: 'Arpão', categoria: 'equipamento', dado_arma: 'D8', bonus: '+10%' }],
    };
    const r = validarFichaImportada('```json\n' + JSON.stringify(completo, null, 2) + '\n```');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const contagem = Object.fromEntries(r.resumo.contagens.map((c) => [c.rotulo, c.quantidade]));
    expect(contagem).toMatchObject({ Maestrias: 1, Seções: 1, Entradas: 1, Itens: 1, 'Atributos preenchidos': 2 });
  });

  it('PC exige e-mail do dono e o guarda em minúsculas', () => {
    expect(erros(texto({ tipo: 'PC' }))).toContain('Ficha de PC precisa do "dono_email" do jogador.');
    const r = validarFichaImportada(texto({ tipo: 'PC', dono_email: ' Ana@Exemplo.com ' }));
    expect(r.ok && r.ficha.dono_email).toBe('ana@exemplo.com');
  });

  it('NPC descarta dono_email', () => {
    const r = validarFichaImportada(texto({ dono_email: 'x@y.com' }));
    expect(r.ok && 'dono_email' in r.ficha).toBe(false);
  });

  it('texto que não é JSON', () => {
    expect(erros('ficha da Lyra: FOR 12')[0]).toMatch(/não é um JSON válido/);
    expect(erros('')).toEqual(['Cole o JSON da ficha.']);
  });

  it('lista todos os problemas de uma vez', () => {
    const lista = erros(
      JSON.stringify({
        formato: 'outro',
        tipo: 'Monstro',
        nome: '',
        atributos: { SOR: { valor: 1 }, AGI: { valor: 1.5, dado: 'D7' } },
        caminhos: [{ caminho: 'fogo' }, { caminho: 'tempo' }, { caminho: 'tempo' }],
        itens: [{ nome: 'Pedra', dado_arma: 'D6' }],
        extra: true,
      }),
    );
    expect(lista).toEqual(
      expect.arrayContaining([
        'O JSON precisa ter "formato": "unipolaris-ficha" e "versao": 1.',
        'O "tipo" precisa ser "PC" ou "NPC".',
        'A ficha precisa de um "nome".',
        'Chave desconhecida no JSON: "extra".',
        'Atributo desconhecido: "SOR". Use FOR, CON, DES, AGI, INT, VON, PER, CAR.',
        'atributos.AGI.valor precisa ser inteiro (pode ser zero ou negativo).',
        'atributos.AGI.dado é um de D4, D6, D8, D10, D12, D20, D100 ou "".',
        expect.stringMatching(/^caminhos\[1\]: "caminho" precisa ser um de/),
        'caminhos[3]: o caminho "tempo" aparece mais de uma vez.',
        'itens[1]: só equipamento tem "dado_arma" e "bonus". Use "categoria": "equipamento" ou tire os dois.',
      ]),
    );
  });

  it('limites do sistema', () => {
    const lista = erros(texto({ sistema: { nivel: 0, resets: 8, bonus_sorte: 7, pm_atual: -1, categoria_energia: 'E', cor: 'azul' } }));
    expect(lista).toEqual(
      expect.arrayContaining([
        'sistema.nivel: inteiro a partir de 1.',
        'sistema.resets: inteiro de 0 a 7.',
        'sistema.bonus_sorte: inteiro de 0 a 6.',
        expect.stringMatching(/^sistema\.pm_atual: inteiro a partir de 0/),
        'sistema.categoria_energia é "D", "C", "B", "A" ou "S".',
        'Chave desconhecida em "sistema": "cor".',
      ]),
    );
  });

  it('raça: texto de até 40 letras ou null', () => {
    const msg = 'sistema.raca é texto de até 40 letras, ou null.';
    for (const raca of [null, '', 'Elfa', 'é'.repeat(40), `  ${'a'.repeat(40)}  `]) {
      expect(validarFichaImportada(texto({ sistema: { raca } })).ok).toBe(true);
    }
    expect(erros(texto({ sistema: { raca: 'a'.repeat(41) } }))).toEqual([msg]);
    expect(erros(texto({ sistema: { raca: 7 } }))).toEqual([msg]);
  });

  it('maestrias: no máximo 5 por atributo e Reset sem pontos', () => {
    const seis = Array.from({ length: 6 }, (_, i) => ({ nome: `M${i}`, atributo: 'FOR' }));
    expect(erros(texto({ maestrias: seis }))).toContain('FOR tem 6 maestrias; cada atributo comporta no máximo 5.');
    expect(erros(texto({ maestrias: [{ nome: 'R', atributo: 'CON', tipo: 'reset', pontos: 10 }] }))).toContain(
      'maestrias[1]: maestria de Reset não tem pontos (use 0).',
    );
  });

  it('dúvidas pendentes impedem a importação', () => {
    expect(erros(texto({ duvidas: ['Qual o dado de AGI?'] }))[0]).toMatch(/"duvidas" sem resposta/);
    expect(validarFichaImportada(texto({ duvidas: [] })).ok).toBe(true);
  });

  it('equipamento leva atributo do dano e efeitos (F15.4)', () => {
    const r = validarFichaImportada(
      texto({
        itens: [
          {
            nome: 'Anel',
            categoria: 'equipamento',
            atributo_dano: 'DES',
            efeitos: [
              { alvo: 'CON', tipo: 'fixo', valor: 300 },
              { alvo: 'hp', tipo: 'percentual', valor: 10 },
            ],
          },
        ],
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.resumo.contagens).toContainEqual({ rotulo: 'Efeitos de equipamento', quantidade: 2 });
  });

  it('recusa efeito em item comum e efeito mal formado (F15.4)', () => {
    expect(erros(texto({ itens: [{ nome: 'Pedra', efeitos: [{ alvo: 'CON', tipo: 'fixo', valor: 1 }] }] }))).toEqual([
      'itens[1]: só equipamento tem "atributo_dano" e "efeitos". Use "categoria": "equipamento" ou tire os dois.',
    ]);
    const lista = erros(
      texto({
        itens: [
          {
            nome: 'Anel',
            categoria: 'equipamento',
            atributo_dano: 'SOR',
            efeitos: [{ alvo: 'sorte', tipo: 'bonus', valor: 0 }],
          },
        ],
      }),
    );
    expect(lista).toHaveLength(4);
    expect(lista[0]).toMatch(/"atributo_dano"/);
    expect(lista[1]).toMatch(/efeitos\[1\]: "alvo"/);
  });
});

describe('validarFichaImportada pelo jogador', () => {
  const jogador = { emailJogador: 'Ana@Exemplo.com' };

  it('PC sem e-mail vira PC do próprio jogador', () => {
    const r = validarFichaImportada(texto({ tipo: 'PC', nome: 'Lyra' }), jogador);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.resumo.donoEmail).toBe('ana@exemplo.com');
    expect(r.ficha.dono_email).toBe('ana@exemplo.com');
  });

  it('recusa NPC, PC de outro e-mail e notas do mestre', () => {
    const npc = validarFichaImportada(texto(), jogador);
    expect(npc.ok ? [] : npc.erros).toContainEqual(expect.stringMatching(/só pode importar o seu próprio PC/));
    const alheio = validarFichaImportada(texto({ tipo: 'PC', dono_email: 'beto@exemplo.com' }), jogador);
    expect(alheio.ok ? [] : alheio.erros).toContainEqual(expect.stringMatching(/beto@exemplo.com/));
    const notas = validarFichaImportada(texto({ tipo: 'PC', notas_mestre: 'segredo' }), jogador);
    expect(notas.ok ? [] : notas.erros).toContainEqual(expect.stringMatching(/Notas do mestre/));
  });

  it('aceita o próprio e-mail escrito no JSON', () => {
    expect(validarFichaImportada(texto({ tipo: 'PC', dono_email: 'ana@exemplo.com' }), jogador).ok).toBe(true);
  });
});

describe('playbook de importação', () => {
  it('os JSONs do playbook passam no validador', async () => {
    const { readFileSync } = await import('node:fs');
    const playbook = readFileSync('public/playbook-importacao-ficha.md', 'utf8');
    const blocos = [...playbook.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((m) => m[1]);
    expect(blocos.length).toBeGreaterThanOrEqual(2);
    for (const bloco of blocos) {
      const r = validarFichaImportada(bloco);
      expect(r.ok ? [] : r.erros).toEqual([]);
    }
  });
});
