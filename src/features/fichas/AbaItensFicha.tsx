import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { FormularioItem } from '../itens/FormularioItem';
import { AcoesItemFicha } from '../itens/AcoesItemFicha';
import { reivindicarItem, definirAtivoItem, definirVisivelItem } from '../itens/itens';

export type ItemFicha = {
  id: string;
  nome: string;
  descricao_md: string;
  ativo: boolean;
  categoria: 'item' | 'equipamento';
  dado_arma: string | null;
  bonus: string;
  visivel_ao_jogador: boolean;
};

export async function buscarItensFicha(personagemId: string): Promise<ItemFicha[]> {
  const { data, error } = await supabase
    .from('itens')
    .select('id, nome, descricao_md, ativo, categoria, dado_arma, bonus, visivel_ao_jogador')
    .eq('personagem_id', personagemId)
    .order('nome')
    .order('id');

  if (error) throw error;
  return (data ?? []).map((item) => ({
    ...item,
    categoria: item.categoria === 'equipamento' ? 'equipamento' : 'item',
  }));
}

function ListaItens({
  itens,
  rotulo,
  acoes,
}: {
  itens: ItemFicha[];
  rotulo: string;
  acoes?: (item: ItemFicha) => ReactNode;
}) {
  if (itens.length === 0) return null;
  return (
    <section className="aba-itens__grupo">
      <h4>{rotulo}</h4>
      <ul className="aba-itens__lista">
        {itens.map((item) => (
          <li key={item.id} className="aba-itens__item">
            <h4>
              {item.nome}
              {acoes?.(item)}
            </h4>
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

function GrupoItens({
  titulo,
  itens,
  acoes,
}: {
  titulo: string;
  itens: ItemFicha[];
  acoes?: (item: ItemFicha) => ReactNode;
}) {
  const ativos = itens.filter((item) => item.ativo);
  const inativos = itens.filter((item) => !item.ativo);
  if (itens.length === 0) return null;
  return (
    <section className="aba-itens__categoria">
      <h3>{titulo}</h3>
      <ListaItens itens={ativos} rotulo="Ativos" acoes={acoes} />
      <ListaItens itens={inativos} rotulo="Inativos" acoes={acoes} />
    </section>
  );
}

// Botões simples de item (spec 6.6/6.7): ativar/desativar para quem pode
// editar a ficha; flag "visível ao jogador" só para o mestre em NPC.
function BotoesItem({
  item,
  podeAlternarAtivo,
  podeMarcarVisivel,
  aoMudar,
}: {
  item: ItemFicha;
  podeAlternarAtivo: boolean;
  podeMarcarVisivel: boolean;
  aoMudar: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function alternarVisivel() {
    setErro(null);
    setEnviando(true);
    try {
      await definirVisivelItem(item.id, !item.visivel_ao_jogador);
      aoMudar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setEnviando(false);
    }
  }

  async function alternarAtivo() {
    setErro(null);
    setEnviando(true);
    try {
      await definirAtivoItem(item.id, !item.ativo);
      aoMudar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <span className="acoes-item">
      {!item.ativo && <span className="item-inativo">(inativo)</span>}
      {podeAlternarAtivo && (
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          disabled={enviando}
          onClick={() => void alternarAtivo()}
        >
          {item.ativo ? 'Desativar' : 'Ativar'}
        </button>
      )}
      {podeMarcarVisivel && (
        <label className="item-visivel">
          <input
            type="checkbox"
            checked={item.visivel_ao_jogador}
            disabled={enviando}
            onChange={() => void alternarVisivel()}
          />
          Visível ao jogador
        </label>
      )}
      {erro && <span role="alert">{erro}</span>}
    </span>
  );
}

export function AbaItensFicha({
  personagemId,
  podeEditar = false,
  podeTransferir = false,
  podeRetirar = false,
  podeAlternarAtivo = false,
  podeMarcarVisivel = false,
  aoMudar,
}: {
  personagemId: string;
  // Criação e reivindicação (jogador na própria ficha).
  podeEditar?: boolean;
  // Transferência para outro PC (jogador, spec 6.4).
  podeTransferir?: boolean;
  // Retirada para o armazém (só o mestre, spec 6.5).
  podeRetirar?: boolean;
  // Ativar/desativar (spec 6.6): dono da ficha ou mestre.
  podeAlternarAtivo?: boolean;
  // Flag "visível ao jogador" por item (spec 6.7): só mestre em NPC.
  podeMarcarVisivel?: boolean;
  aoMudar?: () => void;
}) {
  const [itens, setItens] = useState<ItemFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [idReivindicacao, setIdReivindicacao] = useState('');
  const [reivindicando, setReivindicando] = useState(false);
  const [erroReivindicacao, setErroReivindicacao] = useState<string | null>(null);

  async function handleReivindicar() {
    setErroReivindicacao(null);
    setReivindicando(true);
    try {
      await reivindicarItem(idReivindicacao, personagemId);
      setIdReivindicacao('');
      carregar();
    } catch (falha: unknown) {
      setErroReivindicacao(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setReivindicando(false);
    }
  }

  const carregar = useCallback(() => {
    buscarItensFicha(personagemId)
      .then(setItens)
      .catch((falha: unknown) =>
        setErro(falha instanceof Error ? falha.message : String(falha)),
      );
  }, [personagemId]);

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

  function renderizarAcoes(item: ItemFicha): ReactNode {
    return (
      <>
        <BotoesItem
          item={item}
          podeAlternarAtivo={podeAlternarAtivo}
          podeMarcarVisivel={podeMarcarVisivel}
          aoMudar={carregar}
        />
        {podeTransferir && (
          <AcoesItemFicha
            itemId={item.id}
            modo="transferir"
            excluirPcId={personagemId}
            aoConcluir={carregar}
          />
        )}
        {podeRetirar && (
          <AcoesItemFicha itemId={item.id} modo="retirar" aoConcluir={carregar} />
        )}
      </>
    );
  }

  return (
    <section className="aba-itens">
      <h2>Itens</h2>
      {podeEditar && (
        <FormularioItem
          personagemId={personagemId}
          aoCriar={() => {
            carregar();
            aoMudar?.();
          }}
        />
      )}
      {podeEditar && (
        <form
          className="form-reivindicar-item"
          onSubmit={(evento) => {
            evento.preventDefault();
            void handleReivindicar();
          }}
        >
          <label className="campo">
            <span>ID do item para reivindicar</span>
            <input
              type="text"
              required
              minLength={10}
              maxLength={10}
              placeholder="10 caracteres"
              value={idReivindicacao}
              onChange={(evento) => setIdReivindicacao(evento.target.value)}
            />
          </label>
          <button
            className="botao--secundario"
            type="submit"
            disabled={reivindicando || idReivindicacao.trim().length !== 10}
          >
            {reivindicando ? 'Reivindicando...' : 'Reivindicar'}
          </button>
          {erroReivindicacao && <p role="alert">{erroReivindicacao}</p>}
        </form>
      )}
      {itens.length === 0 ? (
        <p className="texto-suave">Nenhum item.</p>
      ) : (
        <>
          <GrupoItens
            titulo="Equipamentos"
            itens={equipamentos}
            acoes={renderizarAcoes}
          />
          <GrupoItens titulo="Itens" itens={comuns} acoes={renderizarAcoes} />
        </>
      )}
    </section>
  );
}
