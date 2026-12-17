import { supabase } from '../../shared/supabase';
import { buscarMidiasPorIds, criarUrlImagemCompleta, type MidiaResumo } from '../imagens/bibliotecaImagens';

export type PapelImagemFicha = 'icone' | 'retrato';

export type ImagemFicha = {
  papel: PapelImagemFicha;
  midiaId: string;
  nome: string;
  url: string | null;
  visivelAoJogador: boolean;
};

export async function buscarImagensFicha(personagemId: string): Promise<ImagemFicha[]> {
  const { data: linhas, error } = await supabase
    .from('imagens_personagem')
    .select('papel, midia_id, visivel_ao_jogador')
    .eq('personagem_id', personagemId);
  if (error) throw error;
  if (!linhas || linhas.length === 0) return [];

  const midias = await buscarMidiasPorIds(linhas.map((linha) => linha.midia_id));
  const porId = new Map<string, MidiaResumo>(midias.map((midia) => [midia.id, midia]));

  return Promise.all(
    linhas.map(async (linha) => {
      const midia = porId.get(linha.midia_id);
      let url: string | null = null;
      if (midia) {
        try {
          url = await criarUrlImagemCompleta(midia);
        } catch {
          url = null;
        }
      }
      return {
        papel: linha.papel as PapelImagemFicha,
        midiaId: linha.midia_id,
        nome: midia?.nome ?? '',
        url,
        visivelAoJogador: linha.visivel_ao_jogador,
      };
    }),
  );
}

export async function salvarImagemFicha(
  personagemId: string,
  papel: PapelImagemFicha,
  midiaId: string,
): Promise<void> {
  const { error } = await supabase.from('imagens_personagem').upsert(
    { personagem_id: personagemId, papel, midia_id: midiaId },
    { onConflict: 'personagem_id,papel' },
  );
  if (error) throw error;
}

export async function removerImagemFicha(
  personagemId: string,
  papel: PapelImagemFicha,
): Promise<void> {
  const { error } = await supabase
    .from('imagens_personagem')
    .delete()
    .eq('personagem_id', personagemId)
    .eq('papel', papel);
  if (error) throw error;
}

export async function definirVisibilidadeImagemFicha(
  personagemId: string,
  papel: PapelImagemFicha,
  visivel: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('imagens_personagem')
    .update({ visivel_ao_jogador: visivel })
    .eq('personagem_id', personagemId)
    .eq('papel', papel);
  if (error) throw error;
}
