import { supabase } from '../../shared/supabase';
import { listarIdsMeusPcs } from './pcAtivo';
import { semRacaRepetida } from './raca';
import { buscarSecoes, type SecaoComEntradas } from './secoes';
import { lerCamposEntrada, type CampoEntrada } from './camposEntrada';
import { CODIGOS_ATRIBUTO, type AtributoFicha } from './atributos';
import {
  buscarEfeitosAtivos,
  buscarRecebidos,
  montarVisaoCalculo,
  type BonusFicha,
  type FichaSistema,
  type VisaoCalculo,
} from './calculo';
import {
  buscarCaminhos,
  buscarMaestrias,
  buscarPericias,
  type CaminhoFicha,
  type MaestriaFicha,
  type PericiaFicha,
} from './maestriasPericias';

export type NpcListaItem = {
  id: string;
  nome: string;
};

export type PcListaItem = NpcListaItem & {
  /** Falso = morto: vai para a aba Arquivados (F17.1). */
  ativo: boolean;
  /** PC (arquivado) de quem está olhando. */
  proprio: boolean;
};

export type CampoCabecalhoLeitura = {
  chave: string;
  valor: string | null;
};

export type TextoLeitura = {
  tipo: string;
  textoMd: string;
};

export type EntradaLeitura = {
  titulo: string;
  descricaoMd: string;
  campos: CampoEntrada[];
};

export type SecaoLeitura = {
  nome: string;
  entradas: EntradaLeitura[];
};

export type FichaNpcLeitura = {
  atributos: AtributoFicha[];
  cabecalho: CampoCabecalhoLeitura[];
  secoes: SecaoLeitura[];
  textos: TextoLeitura[];
  sistema: FichaSistema | null;
  visao: VisaoCalculo | null;
  bonus: BonusFicha[];
  maestrias: MaestriaFicha[];
  pericias: PericiaFicha[];
  caminhos: CaminhoFicha[];
};

const ROTULOS_TEXTO: Record<string, string> = {
  anotacoes: 'Anotações',
  maestrias: 'Maestrias',
  pericias: 'Perícias',
};

export function rotuloTextoFicha(tipo: string): string {
  return ROTULOS_TEXTO[tipo] ?? tipo;
}

export async function listarNpcsJogador(): Promise<NpcListaItem[]> {
  const { data, error } = await supabase
    .from('personagens')
    .select('id, nome')
    .eq('tipo', 'NPC')
    // O familiar do próprio PC também vem do banco, mesmo não liberado; ele
    // aparece na aba Familiares, e não aqui (spec 5.14).
    .eq('liberado_ao_jogador', true)
    .order('nome');

  if (error) throw error;
  return data ?? [];
}

// PCs são visíveis a todos os jogadores (só o nome, spec 5.10); o RLS das
// demais tabelas decide o que aparece ao abrir a ficha. O PC vivo de quem olha
// fica de fora (F17.6): ele já tem a aba Ficha. O arquivado vem, porque é pela
// aba Arquivados que o jogador revê a ficha antiga (F17.1).
export async function listarPcsJogador(email: string): Promise<PcListaItem[]> {
  const [pcs, meus] = await Promise.all([
    supabase.from('personagens').select('id, nome, ativo').eq('tipo', 'PC').order('nome'),
    listarIdsMeusPcs(email),
  ]);

  if (pcs.error) throw pcs.error;
  return (pcs.data ?? [])
    .filter((pc) => !(pc.ativo && meus.has(pc.id)))
    .map((pc) => ({ id: pc.id, nome: pc.nome, ativo: pc.ativo, proprio: meus.has(pc.id) }));
}

export async function buscarFichaNpcLeitura(personagemId: string): Promise<FichaNpcLeitura> {
  const [atributos, cabecalho, secoes, textos, sistema, bonus, maestrias, pericias, caminhos, efeitos, recebidos] =
    await Promise.all([
      supabase
        .from('atributos_personagem')
        .select('codigo, valor, dado, principal, sacrificio_percentual')
        .eq('personagem_id', personagemId),
      supabase
        .from('campos_cabecalho')
        .select('chave, valor')
        .eq('personagem_id', personagemId)
        .order('ordem'),
      buscarSecoes(personagemId),
      // Sem filtro de tipo: o RLS decide o que volta (anotações liberadas por
      // parte, tudo na ficha arquivada, linhas visíveis em NPC).
      supabase
        .from('textos_personagem')
        .select('tipo, texto_md')
        .eq('personagem_id', personagemId),
      supabase
        .from('ficha_sistema')
        .select('*')
        .eq('personagem_id', personagemId)
        .maybeSingle(),
      supabase
        .from('bonus_ficha')
        .select('*')
        .eq('personagem_id', personagemId)
        .order('ordem')
        .order('criado_em'),
      buscarMaestrias(personagemId),
      buscarPericias(personagemId),
      buscarCaminhos(personagemId),
      // Só os efeitos de equipamentos que o jogador pode ver (RLS do item).
      buscarEfeitosAtivos(personagemId),
      buscarRecebidos(personagemId),
    ]);

  if (atributos.error) throw atributos.error;
  if (cabecalho.error) throw cabecalho.error;
  if (textos.error) throw textos.error;
  if (sistema.error) throw sistema.error;
  if (bonus.error) throw bonus.error;

  const secoesLeitura: SecaoLeitura[] = (secoes as SecaoComEntradas[]).map((secao) => ({
    nome: secao.nome,
    entradas: secao.entradas.map((entrada) => ({
      titulo: entrada.titulo,
      descricaoMd: entrada.descricao_md,
      campos: lerCamposEntrada(entrada.campos),
    })),
  }));

  const atributosFicha = (atributos.data ?? [])
    .map((a) => ({
      codigo: a.codigo as AtributoFicha['codigo'],
      valor: a.valor,
      dado: a.dado,
      principal: a.principal,
      sacrificioPercentual: a.sacrificio_percentual ?? 0,
    }))
    .sort(
      (a, b) => CODIGOS_ATRIBUTO.indexOf(a.codigo) - CODIGOS_ATRIBUTO.indexOf(b.codigo),
    );

  const sistemaFicha = sistema.data;
  const bonusLista = bonus.data ?? [];
  const visao =
    sistemaFicha && atributosFicha.length > 0
      ? montarVisaoCalculo({
          sistema: sistemaFicha,
          atributos: atributosFicha,
          bonus: bonusLista,
          efeitos,
          recebidos,
          maestrias: maestrias.map((m) => ({
            atributo: m.atributo as AtributoFicha['codigo'],
            acoesExtras: m.acoes_extras,
            nome: m.nome,
          })),
        })
      : null;

  return {
    atributos: atributosFicha,
    // Sem os cálculos (visao), a raça do campo próprio não aparece na leitura.
    cabecalho: semRacaRepetida(cabecalho.data ?? [], visao && sistemaFicha?.raca),
    secoes: secoesLeitura,
    textos: (textos.data ?? []).map((t) => ({ tipo: t.tipo, textoMd: t.texto_md })),
    sistema: sistemaFicha,
    visao,
    bonus: bonusLista,
    maestrias,
    pericias,
    caminhos,
  };
}
