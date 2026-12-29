import type { CSSProperties } from 'react';
import { supabase } from '../../shared/supabase';
import type { Tables, TablesInsert } from '../../tipos/database';
import type { Papel } from '../auth/papel';
import { clarearParaDesenho } from '../fichas/coresEnergia';
import { idsCobertosPorLiberacoes } from '../fichas/loreLiberada';
import { buscarMidiasPorIds, criarUrlImagemCompleta, criarUrlMiniatura } from '../imagens/bibliotecaImagens';
import { caminhoDoNo, type LiberacaoLore, type NoLore } from '../lore/lore';

// Facções da campanha (F20.1; spec 7.11). O RLS só entrega ao jogador a facção com algo que
// ele já pode ver e as ligações não secretas: a tela não esconde nada por conta própria.
// Não confundir com ficha_sistema.faccao, que é a Ascensão (Solar ou Lunar) da ficha.

export type Faccao = Tables<'faccoes'>;
export type LigacaoFaccao = Tables<'faccao_ligacoes'>;
type No = Pick<NoLore, 'id' | 'titulo' | 'pai_id' | 'tipo'>;
type Personagem = Pick<Tables<'personagens'>, 'id' | 'nome' | 'tipo' | 'ativo' | 'liberado_ao_jogador'>;

export type DadosFaccoes = {
  faccoes: readonly Faccao[];
  ligacoes: readonly LigacaoFaccao[];
  nos: readonly No[];
  personagens: readonly Personagem[];
  /** Só o mestre precisa: diz a ele o que os jogadores já veem. */
  liberacoes: readonly LiberacaoLore[];
};

export type ConteudoFaccao = {
  id: string;
  tipo: 'documento' | 'personagem';
  nome: string;
  /** Pastas do documento; "PC" ou "NPC" do personagem. */
  detalhe: string;
  /** Pelo menos um jogador vê o conteúdo. */
  liberado: boolean;
  personagem?: Personagem;
};

export type MembroFaccao = ConteudoFaccao & { ligacaoId: string; secreta: boolean };
export type FaccaoComMembros = Faccao & { membros: MembroFaccao[] };

/** Tudo o que pode entrar numa facção: documentos da lore e personagens. */
export function montarConteudos({ nos, personagens, liberacoes }: DadosFaccoes): ConteudoFaccao[] {
  const pcsAtivos = new Set(personagens.filter((p) => p.tipo === 'PC' && p.ativo).map((p) => p.id));
  const liberados = idsCobertosPorLiberacoes(liberacoes.filter((l) => pcsAtivos.has(l.personagem_id)), nos);
  const porId = new Map(nos.map((no) => [no.id, no]));

  const documentos = nos
    .filter((no) => no.tipo === 'documento')
    .map((no): ConteudoFaccao => {
      const pasta = no.pai_id ? porId.get(no.pai_id) : undefined;
      return {
        id: no.id,
        tipo: 'documento',
        nome: no.titulo,
        detalhe: pasta ? caminhoDoNo(pasta, nos) : '',
        liberado: liberados.has(no.id),
      };
    });
  const pessoas = personagens.map((personagem): ConteudoFaccao => ({
    id: personagem.id,
    tipo: 'personagem',
    nome: personagem.nome,
    detalhe: personagem.tipo === 'PC' && !personagem.ativo ? 'PC · Morto' : personagem.tipo,
    liberado: personagem.tipo === 'PC' || personagem.liberado_ao_jogador,
    personagem,
  }));

  const porNome = (a: ConteudoFaccao, b: ConteudoFaccao) => a.nome.localeCompare(b.nome, 'pt-BR');
  return [...documentos.sort(porNome), ...pessoas.sort(porNome)];
}

/** Cada facção com os assuntos e, depois, os personagens. */
export function montarFaccoes(dados: DadosFaccoes, conteudos: readonly ConteudoFaccao[]): FaccaoComMembros[] {
  return [...dados.faccoes]
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((faccao) => {
      const ligacoes = new Map(
        dados.ligacoes.filter((l) => l.faccao_id === faccao.id).map((l) => [l.no_id ?? l.personagem_id, l]),
      );
      const membros = conteudos.flatMap((conteudo): MembroFaccao[] => {
        const ligacao = ligacoes.get(conteudo.id);
        return ligacao ? [{ ...conteudo, ligacaoId: ligacao.id, secreta: ligacao.secreta }] : [];
      });
      return { ...faccao, membros };
    });
}

export function contagemDaFaccao(membros: readonly MembroFaccao[]): string {
  const assuntos = membros.filter((m) => m.tipo === 'documento').length;
  const personagens = membros.length - assuntos;
  return `${assuntos} ${assuntos === 1 ? 'assunto' : 'assuntos'} · ${personagens} ${personagens === 1 ? 'personagem' : 'personagens'}`;
}

/** Pelo menos um jogador já vê a facção. */
export function faccaoDescoberta(membros: readonly MembroFaccao[]): boolean {
  return membros.some((m) => m.liberado && !m.secreta);
}

export function situacaoDoMembro({ personagem, liberado }: ConteudoFaccao): string {
  if (personagem?.tipo === 'PC') return 'Nome visível a todos';
  return liberado ? 'Já liberado' : 'Não liberado';
}

// ---------- cor ----------

/** Atalhos do modelo aprovado (design/modelos/faccoes.html). */
export const CORES_PRONTAS: ReadonlyArray<{ nome: string; cor: string }> = [
  { nome: 'Dourado', cor: '#f2c14e' },
  { nome: 'Violeta', cor: '#a78bfa' },
  { nome: 'Azul', cor: '#74a8ff' },
  { nome: 'Verde', cor: '#5fcf8a' },
  { nome: 'Vermelho', cor: '#f0686e' },
  { nome: 'Laranja', cor: '#f0944d' },
  { nome: 'Rosa', cor: '#ef8fc4' },
  { nome: 'Prata', cor: '#b9bfd6' },
];
export const COR_INICIAL = '#a78bfa';

/** A cor escura demais só clareia no desenho; o código guardado não muda. */
export function estiloDaCor(cor: string): CSSProperties {
  return { '--cor-faccao': clarearParaDesenho(cor) } as CSSProperties;
}

export function corEscuraDemais(cor: string): boolean {
  return clarearParaDesenho(cor) !== cor;
}

// ---------- banco ----------

export function mensagemErro(falha: unknown): string {
  const mensagem = (falha as { message?: unknown } | null)?.message;
  return typeof mensagem === 'string' ? mensagem : String(falha);
}

export async function buscarDadosFaccoes(papel: Papel): Promise<DadosFaccoes> {
  const [faccoes, ligacoes, nos, personagens, liberacoes] = await Promise.all([
    supabase.from('faccoes').select('*'),
    supabase.from('faccao_ligacoes').select('*'),
    supabase.from('nos_lore').select('id, titulo, pai_id, tipo'),
    supabase.from('personagens').select('id, nome, tipo, ativo, liberado_ao_jogador'),
    papel === 'mestre' ? supabase.from('liberacoes_lore').select('*') : null,
  ]);
  const erro = faccoes.error ?? ligacoes.error ?? nos.error ?? personagens.error ?? liberacoes?.error;
  if (erro) throw erro;
  return {
    faccoes: faccoes.data ?? [],
    ligacoes: ligacoes.data ?? [],
    nos: nos.data ?? [],
    personagens: personagens.data ?? [],
    liberacoes: liberacoes?.data ?? [],
  };
}

export type IconeFaccao = { url: string; pixel: boolean };

/** Ícones por id da mídia; o que não abrir fica com o estandarte. */
export async function buscarIcones(faccoes: readonly Faccao[]): Promise<ReadonlyMap<string, IconeFaccao>> {
  const ids = [...new Set(faccoes.flatMap((f) => (f.midia_id ? [f.midia_id] : [])))];
  const midias = await buscarMidiasPorIds(ids);
  const pares = await Promise.all(
    midias.map(async (midia) => {
      const pixel = midia.tipo === 'pixel_art';
      try {
        // A pixel art é pequena: inteira, ela não perde o contorno.
        const url = (pixel ? null : await criarUrlMiniatura(midia)) ?? (await criarUrlImagemCompleta(midia));
        return [[midia.id, { url, pixel }] as const];
      } catch {
        return [];
      }
    }),
  );
  return new Map(pares.flat());
}

export async function salvarFaccao(
  id: string | null,
  campos: Pick<Faccao, 'nome' | 'cor' | 'descricao' | 'midia_id'>,
): Promise<string> {
  const consulta = id
    ? supabase.from('faccoes').update(campos).eq('id', id)
    : supabase.from('faccoes').insert(campos);
  const { data, error } = await consulta.select('id').single();
  if (error) throw error;
  return data.id;
}

export async function apagarFaccao(id: string): Promise<void> {
  const { error } = await supabase.from('faccoes').delete().eq('id', id).select('id').single();
  if (error) throw error;
}

export type AlvoFaccao = Pick<ConteudoFaccao, 'id' | 'tipo'>;

export async function ligarAFaccao(faccaoId: string, { id, tipo }: AlvoFaccao, secreta = false): Promise<void> {
  const linha: TablesInsert<'faccao_ligacoes'> = {
    faccao_id: faccaoId,
    secreta,
    ...(tipo === 'documento' ? { no_id: id } : { personagem_id: id }),
  };
  const { error } = await supabase.from('faccao_ligacoes').insert(linha);
  if (error) throw error;
}

export async function mudarSegredo(ligacaoId: string, secreta: boolean): Promise<void> {
  const { error } = await supabase
    .from('faccao_ligacoes')
    .update({ secreta })
    .eq('id', ligacaoId)
    .select('id')
    .single();
  if (error) throw error;
}

export async function tirarDaFaccao(ligacaoId: string): Promise<void> {
  const { error } = await supabase.from('faccao_ligacoes').delete().eq('id', ligacaoId);
  if (error) throw error;
}

export type DocumentoAberto = Pick<NoLore, 'titulo' | 'conteudo_md' | 'ano_mundo' | 'texto_data'>;

export async function buscarDocumento(id: string): Promise<DocumentoAberto> {
  const { data, error } = await supabase
    .from('nos_lore')
    .select('titulo, conteudo_md, ano_mundo, texto_data')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('O documento não está mais disponível.');
  return data;
}

/** As facções de um documento ou personagem, e todas as que existem (mestre). */
export async function buscarFaccoesDe({ id, tipo }: AlvoFaccao) {
  const [faccoes, ligacoes] = await Promise.all([
    supabase.from('faccoes').select('id, nome, cor').order('nome'),
    supabase
      .from('faccao_ligacoes')
      .select('id, faccao_id, secreta')
      .eq(tipo === 'documento' ? 'no_id' : 'personagem_id', id),
  ]);
  if (faccoes.error) throw faccoes.error;
  if (ligacoes.error) throw ligacoes.error;
  return { faccoes: faccoes.data ?? [], ligacoes: ligacoes.data ?? [] };
}
