import { supabase } from '../../shared/supabase';
import type { Papel } from '../auth/papel';
import { listarVinculosComDivisao } from '../fichas/familiares';

// F10.1 — backup em JSON com o escopo do papel. A mágica é o RLS:
// cada select abaixo já devolve só o que o usuário pode ver (o
// jogador recebe a própria ficha, o liberado etc.; o mestre, tudo).
// Ficam de fora logins (usuarios_autorizados), inscrições de push e
// pendências transitórias do mestre — nada disso é "dado da campanha".

export const TABELAS_BACKUP = [
  'personagens',
  'atributos_personagem',
  'bonus_ficha',
  'ficha_sistema',
  'caminhos_personagem',
  'campos_cabecalho',
  'secoes',
  'textos_personagem',
  'entradas',
  'imagens_personagem',
  'maestrias_personagem',
  'pericias_personagem',
  'relacoes',
  'notas_mestre',
  'itens',
  'efeitos_item',
  'midias',
  'midia_referencias',
  'nos_lore',
  'liberacoes_lore',
  'faccoes',
  'faccao_ligacoes',
  'liberacoes_pc',
  'links',
  'guias_sessao',
  'guia_secoes',
  'guia_itens',
  'fichas_versoes',
  'conhecimentos',
  'atalhos_sistema',
  'pdfs_sistema',
  'configuracao_mesa',
  'preferencias_usuario',
] as const;

export type DadosBackup = Record<string, Record<string, unknown>[]>;

export type BackupJson = {
  versao: 1;
  exportado_em: string;
  papel: Papel;
  tabelas_com_erro: string[];
  dados: DadosBackup;
};

type Linha = Record<string, unknown>;

// O banco recusa select('*') em personagens: o vínculo e a divisão de
// status só saem pela função que confere quem pode vê-los (spec 5.14).
const COLUNAS_PERSONAGENS =
  'id, tipo, nome, dono_email, liberado_ao_jogador, nivel_ameaca_liberado, atributos_liberados_ao_jogador, ativo, criado_em';

async function buscarPersonagens(): Promise<Linha[]> {
  const [{ data, error }, vinculos] = await Promise.all([
    supabase.from('personagens').select(COLUNAS_PERSONAGENS),
    listarVinculosComDivisao(),
  ]);
  if (error) throw new Error(`personagens: ${error.message}`);
  return (data ?? []).map((linha) => {
    const vinculo = vinculos.get(linha.id);
    if (!vinculo) return { ...linha, vinculado_a_id: null };
    const { ligada, porcentagem, sentido, alvos } = vinculo.divisao;
    return {
      ...linha,
      vinculado_a_id: vinculo.donoId,
      divisao_ligada: ligada,
      divisao_porcentagem: porcentagem,
      divisao_sentido: sentido,
      divisao_alvos: alvos,
    };
  });
}

// select('*') em tabela dinâmica perde a tipagem do client — o cast
// deixa explícito que a linha é genérica e o RLS é quem filtra.
async function buscarTabela(tabela: string): Promise<Linha[]> {
  const consulta = supabase.from(tabela as 'personagens') as unknown as {
    select: (colunas: string) => PromiseLike<{
      data: Linha[] | null;
      error: { message: string } | null;
    }>;
  };
  const { data, error } = await consulta.select('*');
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data ?? [];
}

export async function montarJsonBackup(papel: Papel): Promise<BackupJson> {
  const dados: DadosBackup = {};
  const tabelasComErro: string[] = [];
  for (const tabela of TABELAS_BACKUP) {
    try {
      dados[tabela] = tabela === 'personagens' ? await buscarPersonagens() : await buscarTabela(tabela);
    } catch {
      tabelasComErro.push(tabela);
    }
  }
  return {
    versao: 1,
    exportado_em: new Date().toISOString(),
    papel,
    tabelas_com_erro: tabelasComErro,
    dados,
  };
}

export function nomeArquivoBackupJson(): string {
  const carimbo = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `backup-campanha-${carimbo}.json`;
}

export function baixarJson(backup: BackupJson): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivoBackupJson();
  link.click();
  URL.revokeObjectURL(url);
}
