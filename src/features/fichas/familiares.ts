import { supabase } from '../../shared/supabase';
import type { OpcaoPersonagem } from '../../ui/buscaPersonagem';
import type { RecursoAjuste } from './ajusteRapido';
import type { Divisao } from './divisaoVinculo';
import { descartarLeiturasFicha } from './leiturasFicha';

// Familiares (spec 5.14): PC ou NPC ligado a outro personagem. A coluna do
// vínculo não se lê na tabela; a função do banco devolve só os que cada um pode
// conhecer.

/** Familiar → a quem está ligado. */
export type Vinculos = ReadonlyMap<string, string>;

export type PersonagemDoVinculo = {
  id: string;
  nome: string;
  tipo: 'PC' | 'NPC';
  ativo: boolean;
};

type Relacao = {
  /** Nulo quando a relação foi apagada, ou não é de quem olha. */
  afinidade: number | null;
  nota: string | null;
};

export type Familiar = PersonagemDoVinculo & Relacao & { divisao: Divisao };

export type VinculosDaFicha = {
  familiares: Familiar[];
  ligadoA: Familiar | null;
};

export type FamiliarMestre = PersonagemDoVinculo & Relacao & {
  liberadoAoJogador: boolean;
  dono: PersonagemDoVinculo;
};

/** Cada vínculo que quem olha conhece, com a divisão de status dele (F17.10). */
export async function listarVinculosComDivisao(): Promise<ReadonlyMap<string, { donoId: string; divisao: Divisao }>> {
  const { data, error } = await supabase.rpc('vinculos_visiveis');
  if (error) throw error;
  return new Map(
    (data ?? []).map((linha) => [
      linha.personagem_id,
      {
        donoId: linha.vinculado_a_id,
        divisao: {
          ligada: linha.divisao_ligada,
          porcentagem: linha.divisao_porcentagem,
          sentido: linha.divisao_sentido as Divisao['sentido'],
          alvos: linha.divisao_alvos as Divisao['alvos'],
        },
      },
    ]),
  );
}

export async function listarVinculos(): Promise<Vinculos> {
  return new Map([...(await listarVinculosComDivisao())].map(([id, { donoId }]) => [id, donoId]));
}

const CAMPOS = 'id, nome, tipo, ativo' as const;

const SEM_RELACAO: Relacao = { afinidade: null, nota: null };

/** Os familiares de uma ficha e a quem ela está ligada, com nota e afinidade. */
export async function buscarVinculosDaFicha(personagemId: string): Promise<VinculosDaFicha> {
  const vinculos = await listarVinculosComDivisao();
  const idsFamiliares = [...vinculos].filter(([, v]) => v.donoId === personagemId).map(([id]) => id);
  const daFicha = vinculos.get(personagemId);
  const idDono = daFicha?.donoId;
  const ids = idDono ? [...idsFamiliares, idDono] : idsFamiliares;
  if (ids.length === 0) return { familiares: [], ligadoA: null };

  const [personagens, relacoes] = await Promise.all([
    supabase.from('personagens').select(CAMPOS).in('id', ids).order('nome'),
    supabase
      .from('relacoes')
      .select('personagem_id, alvo_id, afinidade, nota_curta')
      .in('personagem_id', idDono ? [personagemId, idDono] : [personagemId])
      .in('alvo_id', idDono ? [...idsFamiliares, personagemId] : idsFamiliares),
  ]);
  if (personagens.error) throw personagens.error;
  if (relacoes.error) throw relacoes.error;

  const relacaoDe = (dono: string, familiar: string): Relacao => {
    const linha = relacoes.data?.find((r) => r.personagem_id === dono && r.alvo_id === familiar);
    return linha ? { afinidade: linha.afinidade, nota: linha.nota_curta } : SEM_RELACAO;
  };
  const lista = personagens.data ?? [];
  const dono = lista.find((p) => p.id === idDono);
  return {
    familiares: lista.flatMap((p) => {
      const vinculo = vinculos.get(p.id);
      return vinculo?.donoId === personagemId
        ? [{ ...p, ...relacaoDe(personagemId, p.id), divisao: vinculo.divisao }]
        : [];
    }),
    ligadoA: dono && daFicha ? { ...dono, ...relacaoDe(dono.id, personagemId), divisao: daFicha.divisao } : null,
  };
}

/** Tudo que a pílula Familiares do mestre mostra e oferece nos diálogos. */
export async function listarFamiliaresMestre(): Promise<{
  familiares: FamiliarMestre[];
  personagens: PersonagemDoVinculo[];
  vinculos: Vinculos;
}> {
  const [vinculos, personagens] = await Promise.all([
    listarVinculos(),
    supabase.from('personagens').select(`${CAMPOS}, liberado_ao_jogador`).order('nome'),
  ]);
  if (personagens.error) throw personagens.error;
  const lista = personagens.data ?? [];

  const relacoes = new Map<string, Relacao>();
  if (vinculos.size > 0) {
    const { data, error } = await supabase
      .from('relacoes')
      .select('personagem_id, alvo_id, afinidade, nota_curta')
      .in('alvo_id', [...vinculos.keys()]);
    if (error) throw error;
    for (const r of data ?? []) {
      if (vinculos.get(r.alvo_id) === r.personagem_id) {
        relacoes.set(r.alvo_id, { afinidade: r.afinidade, nota: r.nota_curta });
      }
    }
  }

  const porId = new Map(lista.map((p) => [p.id, p]));
  const familiares = lista.flatMap(({ liberado_ao_jogador, ...p }) => {
    const dono = porId.get(vinculos.get(p.id) ?? '');
    if (!dono) return [];
    return [{
      ...p,
      ...(relacoes.get(p.id) ?? SEM_RELACAO),
      liberadoAoJogador: liberado_ao_jogador,
      dono: { id: dono.id, nome: dono.nome, tipo: dono.tipo, ativo: dono.ativo },
    }];
  });
  return { familiares, personagens: lista, vinculos };
}

// ---------- escolhas dos diálogos ----------

/** O que a lista mostra ao lado do nome. O PC ligado continua sendo PC. */
export function tipoNoVinculo(p: PersonagemDoVinculo, vinculos: Vinculos): 'PC' | 'NPC' | 'Familiar' {
  return p.tipo === 'NPC' && vinculos.has(p.id) ? 'Familiar' : p.tipo;
}

function opcao(p: PersonagemDoVinculo, vinculos: Vinculos): OpcaoPersonagem {
  return { id: p.id, nome: p.nome, tipo: tipoNoVinculo(p, vinculos) };
}

/** Quem pode virar familiar: vivos sem vínculo, os NPCs primeiro. */
export function opcoesSemVinculo(personagens: readonly PersonagemDoVinculo[], vinculos: Vinculos): OpcaoPersonagem[] {
  const livres = personagens.filter((p) => p.ativo && !vinculos.has(p.id));
  return [...livres.filter((p) => p.tipo === 'NPC'), ...livres.filter((p) => p.tipo === 'PC')].map((p) =>
    opcao(p, vinculos),
  );
}

/** Está ligado a `topo`, direto ou por outros familiares. */
export function estaAbaixoDe(id: string, topo: string, vinculos: Vinculos): boolean {
  const vistos = new Set<string>();
  for (let dono = vinculos.get(id); dono && !vistos.has(dono); dono = vinculos.get(dono)) {
    if (dono === topo) return true;
    vistos.add(dono);
  }
  return false;
}

/** A quem `familiarId` pode ser ligado: vivos, menos quem fecharia um círculo e o dono de hoje. */
export function opcoesDeDono(
  personagens: readonly PersonagemDoVinculo[],
  vinculos: Vinculos,
  familiarId?: string,
): OpcaoPersonagem[] {
  return personagens
    .filter(
      (p) =>
        p.ativo &&
        (!familiarId ||
          (p.id !== familiarId && vinculos.get(familiarId) !== p.id && !estaAbaixoDe(p.id, familiarId, vinculos))),
    )
    .map((p) => opcao(p, vinculos));
}

// ---------- operações ----------

export type DadosVinculo = { donoId: string; afinidade: number; nota: string };

/** Devolve o id do NPC criado. */
export async function criarFamiliar(nome: string, dados: DadosVinculo): Promise<string> {
  const { data, error } = await supabase.rpc('criar_familiar', {
    p_nome: nome,
    p_vinculado_a: dados.donoId,
    p_afinidade: dados.afinidade,
    p_nota: dados.nota,
  });
  if (error) throw error;
  return data;
}

/** Liga, ou passa o vínculo de quem já está ligado a alguém. */
export async function ligarFamiliar(personagemId: string, dados: DadosVinculo): Promise<void> {
  const { error } = await supabase.rpc('ligar_familiar', {
    p_personagem: personagemId,
    p_vinculado_a: dados.donoId,
    p_afinidade: dados.afinidade,
    p_nota: dados.nota,
  });
  if (error) throw error;
}

export async function desfazerVinculo(personagemId: string): Promise<void> {
  const { error } = await supabase.rpc('desfazer_vinculo', { p_personagem: personagemId });
  if (error) throw error;
}

/** Só o mestre. Se a relação foi apagada, ela volta; a nota não muda. */
export async function mudarAfinidadeFamiliar(donoId: string, familiarId: string, afinidade: number): Promise<void> {
  const { error } = await supabase
    .from('relacoes')
    .upsert({ personagem_id: donoId, alvo_id: familiarId, afinidade }, { onConflict: 'personagem_id,alvo_id' });
  if (error) throw error;
}

/** Atalho de Vida, Estamina e PM: a única escrita do jogador na ficha do familiar. */
export async function ajustarRecursoFamiliar(
  familiarId: string,
  recurso: RecursoAjuste,
  valor: number,
): Promise<void> {
  descartarLeiturasFicha();
  const { error } = await supabase.rpc('ajustar_recurso_familiar', {
    p_familiar: familiarId,
    p_recurso: recurso,
    p_valor: valor,
  });
  if (error) throw error;
}
