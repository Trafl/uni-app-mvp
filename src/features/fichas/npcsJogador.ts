import { supabase } from '../../shared/supabase';
import { buscarSecoes, type SecaoComEntradas } from './secoes';
import { lerCamposEntrada, type CampoEntrada } from './camposEntrada';
import { CODIGOS_ATRIBUTO, type AtributoFicha } from './atributos';

export type NpcListaItem = {
  id: string;
  nome: string;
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
    .order('nome');

  if (error) throw error;
  return data ?? [];
}

export async function buscarFichaNpcLeitura(personagemId: string): Promise<FichaNpcLeitura> {
  const [atributos, cabecalho, secoes, textos] = await Promise.all([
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
    supabase
      .from('textos_personagem')
      .select('tipo, texto_md')
      .eq('personagem_id', personagemId),
  ]);

  if (atributos.error) throw atributos.error;
  if (cabecalho.error) throw cabecalho.error;
  if (textos.error) throw textos.error;

  const secoesLeitura: SecaoLeitura[] = (secoes as SecaoComEntradas[]).map((secao) => ({
    nome: secao.nome,
    entradas: secao.entradas.map((entrada) => ({
      titulo: entrada.titulo,
      descricaoMd: entrada.descricao_md,
      campos: lerCamposEntrada(entrada.campos),
    })),
  }));

  return {
    atributos: (atributos.data ?? [])
      .map((a) => ({
        codigo: a.codigo as AtributoFicha['codigo'],
        valor: a.valor,
        dado: a.dado,
        principal: a.principal,
        sacrificioPercentual: a.sacrificio_percentual ?? 0,
      }))
      .sort(
        (a, b) =>
          CODIGOS_ATRIBUTO.indexOf(a.codigo) - CODIGOS_ATRIBUTO.indexOf(b.codigo),
      ),
    cabecalho: cabecalho.data ?? [],
    secoes: secoesLeitura,
    textos: (textos.data ?? []).map((t) => ({ tipo: t.tipo, textoMd: t.texto_md })),
  };
}
