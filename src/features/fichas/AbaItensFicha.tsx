import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';

export type ItemFicha = {
  id: string;
  nome: string;
  descricao_md: string;
  ativo: boolean;
};

export async function buscarItensFicha(personagemId: string): Promise<ItemFicha[]> {
  const { data, error } = await supabase
    .from('itens')
    .select('id, nome, descricao_md, ativo')
    .eq('personagem_id', personagemId)
    .order('nome')
    .order('id');

  if (error) throw error;
  return data ?? [];
}

function ListaItens({ itens, rotulo }: { itens: ItemFicha[]; rotulo: string }) {
  if (itens.length === 0) return null;
  return (
    <section className="aba-itens__grupo">
      <h3>{rotulo}</h3>
      <ul className="aba-itens__lista">
        {itens.map((item) => (
          <li key={item.id} className="aba-itens__item">
            <h4>{item.nome}</h4>
            {item.descricao_md.trim() !== '' && (
              <MarkdownTexto>{item.descricao_md}</MarkdownTexto>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AbaItensFicha({ personagemId }: { personagemId: string }) {
  const [itens, setItens] = useState<ItemFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarItensFicha(personagemId)
      .then((lista) => {
        if (ativo) setItens(lista);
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
      <section className="aba-itens">
        <p className="mensagem-erro" role="alert">Não foi possível carregar os itens: {erro}</p>
      </section>
    );
  }
  if (!itens) {
    return (
      <section className="aba-itens">
        <p className="texto-suave">Carregando itens...</p>
      </section>
    );
  }

  const ativos = itens.filter((item) => item.ativo);
  const inativos = itens.filter((item) => !item.ativo);
  if (itens.length === 0) {
    return (
      <section className="aba-itens">
        <h2>Itens</h2>
        <p className="texto-suave">Nenhum item.</p>
      </section>
    );
  }

  return (
    <section className="aba-itens">
      <h2>Itens</h2>
      <ListaItens itens={ativos} rotulo="Ativos" />
      <ListaItens itens={inativos} rotulo="Inativos" />
    </section>
  );
}
