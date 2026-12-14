import { useCallback, useEffect, useState } from 'react';
import { buscarItensArmazem, type ItemArmazem } from './itens';
import { AcoesItemFicha } from './AcoesItemFicha';
import { FormularioItem } from './FormularioItem';

// Armazém de itens do mestre (spec 5.5/6): itens sem dono. O jogador não vê
// esta aba; o mestre cria aqui e entrega o ID ao jogador (entrega na F4.4).
export function AbaArmazemMestre() {
  const [itens, setItens] = useState<ItemArmazem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    buscarItensArmazem()
      .then(setItens)
      .catch((falha: unknown) =>
        setErro(falha instanceof Error ? falha.message : String(falha)),
      );
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (erro) {
    return (
      <section className="aba-itens">
        <p className="mensagem-erro" role="alert">Não foi possível carregar o armazém: {erro}</p>
      </section>
    );
  }
  if (!itens) {
    return (
      <section className="aba-itens">
        <p className="texto-suave">Carregando armazém...</p>
      </section>
    );
  }

  const equipamentos = itens.filter((item) => item.categoria === 'equipamento');
  const comuns = itens.filter((item) => item.categoria === 'item');

  function grupo(titulo: string, lista: ItemArmazem[]) {
    if (lista.length === 0) return null;
    return (
      <section className="aba-itens__categoria">
        <h3>{titulo}</h3>
        <ul className="aba-itens__lista">
          {lista.map((item) => (
            <li key={item.id} className="aba-itens__item">
              <h4>
                {item.nome} <code className="item-id">{item.id}</code>
                <AcoesItemFicha itemId={item.id} modo="entregar" aoConcluir={carregar} />
              </h4>
              {(item.dado_arma || item.bonus.trim() !== '') && (
                <p className="aba-itens__detalhes">
                  {item.dado_arma && <span>Dado: {item.dado_arma}</span>}
                  {item.bonus.trim() !== '' && <span>Bônus: {item.bonus}</span>}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="aba-itens">
      <h2>Armazém de itens</h2>
      <FormularioItem rotuloBotao="Criar no armazém" aoCriar={carregar} />
      {itens.length === 0 ? (
        <p className="texto-suave">O armazém está vazio.</p>
      ) : (
        <>
          {grupo('Equipamentos', equipamentos)}
          {grupo('Itens', comuns)}
        </>
      )}
    </section>
  );
}
