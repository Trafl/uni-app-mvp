import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';

export type ConhecimentoFicha = {
  id: string;
  titulo: string;
  conteudo_md: string;
  origem: 'mestre' | 'jogador';
};

export async function buscarConhecimentosFicha(personagemId: string): Promise<ConhecimentoFicha[]> {
  const [conhecimentos, liberacoes] = await Promise.all([
    supabase
      .from('conhecimentos')
      .select('id, titulo, conteudo_md')
      .eq('personagem_id', personagemId)
      .order('titulo')
      .order('id'),
    supabase
      .from('liberacoes_lore')
      .select('no_id, nos_lore(titulo)')
      .eq('personagem_id', personagemId)
      .order('no_id'),
  ]);

  if (conhecimentos.error) throw conhecimentos.error;
  if (liberacoes.error) throw liberacoes.error;

  const doMestre: ConhecimentoFicha[] = (liberacoes.data ?? [])
    .map((liberacao): ConhecimentoFicha | null => {
      const no = liberacao.nos_lore as { titulo: string } | { titulo: string }[] | null;
      const titulo = Array.isArray(no) ? no[0]?.titulo : no?.titulo;
      return titulo
        ? { id: `lore-${liberacao.no_id}`, titulo, conteudo_md: '', origem: 'mestre' }
        : null;
    })
    .filter((item): item is ConhecimentoFicha => item !== null);

  const doJogador: ConhecimentoFicha[] = (conhecimentos.data ?? []).map((conhecimento) => ({
    id: conhecimento.id,
    titulo: conhecimento.titulo,
    conteudo_md: conhecimento.conteudo_md,
    origem: 'jogador',
  }));

  return [...doMestre, ...doJogador];
}

export function AbaConhecimentosFicha({ personagemId }: { personagemId: string }) {
  const [conhecimentos, setConhecimentos] = useState<ConhecimentoFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarConhecimentosFicha(personagemId)
      .then((lista) => {
        if (ativo) setConhecimentos(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  if (erro) {
    return (
      <section className="aba-conhecimentos">
        <p className="mensagem-erro" role="alert">Não foi possível carregar os conhecimentos: {erro}</p>
      </section>
    );
  }
  if (!conhecimentos) {
    return (
      <section className="aba-conhecimentos">
        <p className="texto-suave">Carregando conhecimentos...</p>
      </section>
    );
  }

  const doMestre = conhecimentos.filter((c) => c.origem === 'mestre');
  const doJogador = conhecimentos.filter((c) => c.origem === 'jogador');

  return (
    <section className="aba-conhecimentos">
      <h2>Conhecimentos</h2>
      {conhecimentos.length === 0 && <p className="texto-suave">Nenhum conhecimento.</p>}
      {doMestre.length > 0 && (
        <section className="aba-conhecimentos__grupo">
          <h3>Liberados pelo mestre</h3>
          <ul className="aba-conhecimentos__lista">
            {doMestre.map((conhecimento) => (
              <li key={conhecimento.id} className="aba-conhecimentos__item">
                <h4>{conhecimento.titulo}</h4>
                <p className="texto-suave">Referência da lore — abra o documento na aba Lore.</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {doJogador.length > 0 && (
        <section className="aba-conhecimentos__grupo">
          <h3>Criados pelo jogador</h3>
          <ul className="aba-conhecimentos__lista">
            {doJogador.map((conhecimento) => (
              <li key={conhecimento.id} className="aba-conhecimentos__item">
                <h4>{conhecimento.titulo}</h4>
                {conhecimento.conteudo_md.trim() !== '' && (
                  <MarkdownTexto>{conhecimento.conteudo_md}</MarkdownTexto>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
