import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';

export type RelacaoFicha = {
  id: string;
  alvoNome: string;
  alvoTipo: string;
  afinidade: number;
  notaCurta: string | null;
};

export async function buscarRelacoesFicha(personagemId: string): Promise<RelacaoFicha[]> {
  const { data: relacoes, error } = await supabase
    .from('relacoes')
    .select('id, alvo_id, afinidade, nota_curta')
    .eq('personagem_id', personagemId)
    .order('id');

  if (error) throw error;
  const lista = relacoes ?? [];
  if (lista.length === 0) return [];

  const { data: alvos, error: erroAlvos } = await supabase
    .from('personagens')
    .select('id, nome, tipo')
    .in('id', lista.map((relacao) => relacao.alvo_id));

  if (erroAlvos) throw erroAlvos;
  const porId = new Map((alvos ?? []).map((alvo) => [alvo.id, alvo]));

  return lista
    .map((relacao) => {
      const alvo = porId.get(relacao.alvo_id);
      if (!alvo) return null;
      return {
        id: relacao.id,
        alvoNome: alvo.nome,
        alvoTipo: alvo.tipo as string,
        afinidade: relacao.afinidade,
        notaCurta: relacao.nota_curta,
      };
    })
    .filter((relacao): relacao is RelacaoFicha => relacao !== null);
}

export function coracoes(afinidade: number): string {
  const cheia = Math.max(0, Math.min(10, afinidade));
  return '♥'.repeat(cheia) + '♡'.repeat(10 - cheia);
}

export function AbaRelacoesFicha({ personagemId }: { personagemId: string }) {
  const [relacoes, setRelacoes] = useState<RelacaoFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarRelacoesFicha(personagemId)
      .then((lista) => {
        if (ativo) setRelacoes(lista);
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
      <section className="aba-relacoes">
        <p className="mensagem-erro" role="alert">Não foi possível carregar as relações: {erro}</p>
      </section>
    );
  }
  if (!relacoes) {
    return (
      <section className="aba-relacoes">
        <p className="texto-suave">Carregando relações...</p>
      </section>
    );
  }

  return (
    <section className="aba-relacoes">
      <h2>Relações</h2>
      {relacoes.length === 0 && <p className="texto-suave">Nenhuma relação.</p>}
      <ul className="aba-relacoes__lista">
        {relacoes.map((relacao) => (
          <li key={relacao.id} className="aba-relacoes__item">
            <div className="aba-relacoes__linha">
              <strong>{relacao.alvoNome}</strong>
              <span className="texto-suave">{relacao.alvoTipo === 'NPC' ? 'NPC' : 'PC'}</span>
              <span className="aba-relacoes__afinidade" title={`Afinidade ${relacao.afinidade}/10`}>
                {coracoes(relacao.afinidade)}
              </span>
            </div>
            {relacao.notaCurta && <p className="aba-relacoes__nota">{relacao.notaCurta}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
