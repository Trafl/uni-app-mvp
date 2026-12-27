import {
  formatarPassivo,
  montarVisaoCalculo,
  type BonusFicha,
  type EfeitoEquipamento,
  type FichaSistema,
} from '../src/features/fichas/calculo';
import type { AtributoFicha } from '../src/features/fichas/atributos';
import { meioParaCima } from '../src/features/fichas/regras/aritmetica';
import { escalaDoCampo } from '../src/features/fichas/regras/bonus';
import { aplicarEfeitosAtributos, parcelasDoPassivo } from '../src/features/fichas/regras/efeitos';
import { pontosDe } from '../src/features/fichas/regras/passivos';
import { BASES_FICHA_NOVA, HP_POR_NIVEL, NIVEIS_RESET, PM_BASE_NOVA } from '../src/features/fichas/regras/tabelas';
import type { AtributoEntrada, ClasseTipo } from '../src/features/fichas/regras/tipos';

type Linha = Record<string, unknown>;
export type TabelasRelatorio = Record<string, Linha[]>;

const CAMPOS = ['hp', 'estamina', 'pm', 'carga', 'velocidade', 'reducao_fisica', 'reducao_magica'] as const;
type Campo = (typeof CAMPOS)[number];
export type Valores = Record<Campo, number>;

export type EntradaRelatorio = {
  sistema: FichaSistema;
  atributos: AtributoFicha[];
  bonus: BonusFicha[];
  efeitos: EfeitoEquipamento[];
};

const niveisAnteriores = (resets: number) =>
  NIVEIS_RESET.slice(0, Math.max(0, resets)).reduce<number>((soma, n) => soma + (n - 1), 0);

// As contas de antes da F17.9 (spec v1.39), guardadas só para a comparação.
export function valoresAntigos({ sistema, atributos, bonus, efeitos }: EntradaRelatorio): Valores {
  const classe = sistema.classe_tipo as ClasseTipo;
  const calcular = (a: readonly AtributoEntrada[]): Valores => {
    const p = (codigo: AtributoEntrada['codigo']) => pontosDe(a, codigo);
    const niveis = Math.max(0, sistema.nivel - 1);
    return {
      hp:
        sistema.hp_base +
        HP_POR_NIVEL[classe] * (niveisAnteriores(sistema.resets) + niveis) +
        500 * Math.max(0, Math.floor(p('CON') / 100)) +
        1000 * sistema.resets,
      estamina: sistema.estamina_base + (classe === 'magico' ? 40 : 50) * niveis + 500 * sistema.resets,
      pm: p('INT') + p('VON') + (classe === 'magico' ? 4 * niveis : 0),
      carga: meioParaCima(p('FOR') * 75, 100, 0),
      velocidade: meioParaCima(p('AGI') * 4, 100, 1),
      reducao_fisica: meioParaCima(p('CON') * 3, 100, 1),
      reducao_magica: meioParaCima((p('INT') + p('VON')) * 4, 200, 1),
    };
  };
  const base = calcular(atributos);
  const comEquipamento = calcular(aplicarEfeitosAtributos(atributos, efeitos).atributos);
  return Object.fromEntries(
    CAMPOS.map((campo) => {
      const total =
        comEquipamento[campo] +
        parcelasDoPassivo(campo, base[campo], efeitos).reduce((t, x) => t + x.quantia, 0) +
        bonus.filter((b) => b.campo === campo).reduce((t, b) => t + Math.round(b.valor * escalaDoCampo(campo)), 0);
      return [campo, campo.startsWith('reducao') ? Math.min(800, total) : total];
    }),
  ) as Valores;
}

// A mesma conversão de supabase/conversoes/f17_9_bases_codice.sql.
export function converter(entrada: EntradaRelatorio, basePronta: boolean, tirarBonusPm: boolean): EntradaRelatorio {
  const { sistema } = entrada;
  if (sistema.bases_codice) return entrada;
  const classe = sistema.classe_tipo as ClasseTipo;
  return {
    ...entrada,
    sistema: {
      ...sistema,
      hp_base: sistema.hp_base + (basePronta ? 0 : HP_POR_NIVEL[classe] * niveisAnteriores(sistema.resets)),
      estamina_base: BASES_FICHA_NOVA[classe].estamina,
      pm_base: PM_BASE_NOVA,
      bases_codice: true,
    },
    bonus: tirarBonusPm
      ? entrada.bonus.filter(
          (b) => !(b.campo === 'pm' && Number(b.valor) === 600 && /^diferença da ficha original/i.test(b.nota)),
        )
      : entrada.bonus,
  };
}

const comeca = (nome: string, prefixo: string) => nome.toLowerCase().startsWith(prefixo.toLowerCase());

export function relatorioCodice(
  dados: TabelasRelatorio,
  prontas: readonly string[],
): { markdown: string; fichas: number } {
  const de = <T,>(tabela: string, id: unknown) =>
    (dados[tabela] ?? []).filter((l) => l.personagem_id === id) as unknown as T[];
  const linhas = [
    '# Antes e depois das contas do Códice (F17.9)',
    '',
    `HP base já com os ciclos anteriores: ${prontas.join(', ') || 'nenhuma ficha'}.`,
    '',
    '| Ficha | Tipo | Classe | Nível | HP | Estamina | PM | Carga | Velocidade | Red. física | Red. mágica | Conferir |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  let fichas = 0;
  const personagens = [...(dados.personagens ?? [])].sort(
    (a, b) => String(b.tipo).localeCompare(String(a.tipo)) || String(a.nome).localeCompare(String(b.nome), 'pt-BR'),
  );
  for (const p of personagens) {
    const sistema = de<FichaSistema>('ficha_sistema', p.id)[0];
    if (!sistema) continue;
    const nome = String(p.nome);
    const classe = sistema.classe_tipo as ClasseTipo;
    const entrada: EntradaRelatorio = {
      sistema,
      atributos: de<AtributoFicha>('atributos_personagem', p.id),
      bonus: de<BonusFicha>('bonus_ficha', p.id),
      efeitos: de<Linha>('itens', p.id)
        .filter((i) => i.ativo && i.categoria === 'equipamento')
        .flatMap((i) =>
          (dados.efeitos_item ?? [])
            .filter((e) => e.item_id === i.id)
            .map((e) => ({
              alvo: e.alvo as EfeitoEquipamento['alvo'],
              tipo: e.tipo as EfeitoEquipamento['tipo'],
              valor: Number(e.valor),
              origem: String(i.nome),
              contaRecursos: e.conta_recursos === true,
            })),
        ),
    };
    const pronta = prontas.some((n) => comeca(nome, n));
    const visao = montarVisaoCalculo({ ...converter(entrada, pronta, pronta && comeca(nome, 'Thorne')), maestrias: [] });
    const linha = (campo: Campo) => visao.linhas.find((l) => l.campo === campo)!;
    const antes = valoresAntigos(entrada);

    const avisos: string[] = [];
    if (antes.hp !== linha('hp').total) avisos.push('a Vida muda');
    if (!pronta && sistema.resets > 0 && sistema.hp_base >= HP_POR_NIVEL[classe] * niveisAnteriores(sistema.resets))
      avisos.push('a HP base parece já ter os ciclos anteriores');
    if (sistema.hp_base === 0) avisos.push('HP base em 0');
    if (linha('pm').cortadoEm !== null)
      avisos.push(
        `PM no teto (nível energético ${sistema.nivel_energetico}, categoria ${sistema.categoria_energia}); ` +
          `excedente ${visao.energia.excedente}, +${visao.energia.bonus}%`,
      );
    const atuais = [
      ['hp', 'HP', sistema.hp_atual],
      ['estamina', 'Estamina', sistema.estamina_atual],
      ['pm', 'PM', sistema.pm_atual],
    ] as const;
    for (const [campo, rotulo, atual] of atuais)
      if (atual !== null && atual > (linha(campo).total ?? 0)) avisos.push(`${rotulo} atual (${atual}) acima do máximo novo`);
    const con = entrada.efeitos.filter((e) => e.alvo === 'CON' && !e.contaRecursos).map((e) => e.origem);
    if (con.length > 0) avisos.push(`CON de equipamento sem a marca: ${[...new Set(con)].join(', ')}`);

    const par = (campo: Campo) => {
      const a = formatarPassivo(campo, antes[campo]);
      const d = formatarPassivo(campo, linha(campo).total);
      return a === d ? a : `${a} → **${d}**`;
    };
    const celulas = [
      nome,
      `${String(p.tipo)}${p.ativo === false ? ' (arquivado)' : ''}`,
      classe === 'magico' ? 'Mágica' : 'Física',
      `${sistema.nivel}, ${sistema.resets} resets`,
      ...CAMPOS.map(par),
      avisos.join('; ') || '—',
    ];
    linhas.push(`| ${celulas.map((c) => c.replace(/\|/g, '/')).join(' | ')} |`);
    fichas += 1;
  }
  return { markdown: `${linhas.join('\n')}\n`, fichas };
}
