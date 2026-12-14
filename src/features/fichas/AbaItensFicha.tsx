import { useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';

export type ItemFicha = {
  id: string;
  nome: string;
  descricao_md: string;
  ativo: boolean;
  categoria: 'item' | 'equipamento';
  dado_arma: string | null;
  bonus: string;
};

export async function buscarItensFicha(personagemId: string): Promise<ItemFicha[]> {
  const { data, error } = await supabase
    .from('itens')
    .select('id, nome, descricao_md, ativo, categoria, dado_arma, bonus')
    .eq('personagem_id', personagemId)
    .order('nome')
    .order('id');

  if (error) throw error;
  return (data ?? []).map((item) => ({
    ...item,
    categoria: item.categoria === 'equipamento' ? 'equipamento' : 'item',
  }));
}

function ListaItens({ itens, rotulo }: { itens: ItemFicha[]; rotulo: string }) {
  if (itens.length === 0) return null;
  return (
    <section className="aba-itens__grupo">
      <h4>{rotulo}</h4>
      <ul className="aba-itens__lista">
        {itens.map((item) => (
          <li key={item.id} className="aba-itens__item">
            <h4>{item.nome}</h4>
            {item.categoria === 'equipamento' && (item.dado_arma || item.bonus.trim() !== '') && (
              <p className="aba-itens__detalhes">
                {item.dado_arma && <span>Dado: {item.dado_arma}</span>}
                {item.bonus.trim() !== '' && <span>Bônus: {item.bonus}</span>}
              </p>
            )}
            {item.descricao_md.trim() !== '' && (
              <MarkdownTexto>{item.descricao_md}</MarkdownTexto>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function GrupoItens({ titulo, itens }: { titulo: string; itens: ItemFicha[] }) {
  const ativos = itens.filter((item) => item.ativo);
  const inativos = itens.filter((item) => !item.ativo);
  if (itens.length === 0) return null;
  return (
    <section className="aba-itens__categoria">
      <h3>{titulo}</h3>
      <ListaItens itens={ativos} rotulo="Ativos" />
      <ListaItens itens={inativos} rotulo="Inativos" />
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

  const equipamentos = itens.filter((item) => item.categoria === 'equipamento');
  const comuns = itens.filter((item) => item.categoria === 'item');

  return (
    <section className="aba-itens">
      <h2>Itens</h2>
      {itens.length === 0 ? (
        <p className="texto-suave">Nenhum item.</p>
      ) : (
        <>
          <GrupoItens titulo="Equipamentos" itens={equipamentos} />
          <GrupoItens titulo="Itens" itens={comuns} />
        </>
      )}
    </section>
  );
}
