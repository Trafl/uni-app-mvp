import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../../shared/supabase';
import { DescricaoItem } from '../itens/DescricaoItem';
import { FormularioItem } from '../itens/FormularioItem';
import { AcoesItemFicha } from '../itens/AcoesItemFicha';
import { ApagarItemFicha } from '../itens/ApagarItemFicha';
import { GradeItens } from '../itens/GradeItens';
import { ImagemItemEditor } from '../itens/ImagemItemEditor';
import { EfeitosEquipamento } from '../itens/EfeitosEquipamento';
import { buscarEfeitosDosItens, type EfeitoItem } from '../itens/efeitosItem';
import type { Papel } from '../auth/papel';
import { buscarImagensItens, type ImagemItem } from '../itens/imagensItem';
import { reivindicarItem, definirAtivoItem, definirVisivelItem } from '../itens/itens';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import '../itens/Itens.css';

import { EVENTO_ITENS_ALTERADOS } from './versaoItens';

export { EVENTO_ITENS_ALTERADOS };

export type ItemFicha = {
  id: string;
  nome: string;
  descricao_md: string;
  ativo: boolean;
  categoria: 'item' | 'equipamento';
  dado_arma: string | null;
  atributo_dano: string | null;
  bonus: string;
  visivel_ao_jogador: boolean;
  imagem: ImagemItem | null;
  // Efeitos do equipamento (F15.2); vazio em item comum.
  efeitos: EfeitoItem[];
};

export async function buscarItensFicha(personagemId: string): Promise<ItemFicha[]> {
  const { data, error } = await supabase
    .from('itens')
    .select('id, nome, descricao_md, ativo, categoria, dado_arma, atributo_dano, bonus, visivel_ao_jogador, midia_id')
    .eq('personagem_id', personagemId)
    .order('nome')
    .order('id');

  if (error) throw error;
  const itens = (data ?? []).map((item) => ({
    id: item.id,
    nome: item.nome,
    descricao_md: item.descricao_md,
    ativo: item.ativo,
    categoria: (item.categoria === 'equipamento' ? 'equipamento' : 'item') as ItemFicha['categoria'],
    dado_arma: item.dado_arma,
    atributo_dano: item.atributo_dano,
    bonus: item.bonus,
    visivel_ao_jogador: item.visivel_ao_jogador,
    midia_id: item.midia_id,
  }));
  const equipamentos = itens.filter((item) => item.categoria === 'equipamento').map((item) => item.id);
  const [imagens, efeitos] = await Promise.all([buscarImagensItens(itens), buscarEfeitosDosItens(equipamentos)]);
  return itens.map((item) => ({
    ...item,
    imagem: imagens.get(item.id) ?? null,
    efeitos: efeitos.get(item.id) ?? [],
  }));
}

function ConteudoItem({
  item,
  acoes,
  editandoImagem,
  podeEditarEfeitos = false,
  aoMudar,
}: {
  item: ItemFicha;
  acoes?: ReactNode;
  editandoImagem?: ReactNode;
  podeEditarEfeitos?: boolean;
  aoMudar?: () => void;
}) {
  return (
    <>
      <h4>
        {item.imagem?.url && (
          <img className="item-imagem" src={item.imagem.url} alt={item.imagem.nome} />
        )}
        <span className="aba-itens__nome">{item.nome}</span>
        {acoes}
        {editandoImagem}
      </h4>
      {item.categoria === 'equipamento' && (item.dado_arma || item.bonus.trim() !== '') && (
        <p className="aba-itens__detalhes">
          {item.dado_arma && <span>Dado: {item.dado_arma}</span>}
          {item.bonus.trim() !== '' && <span>Bônus: {item.bonus}</span>}
        </p>
      )}
      {item.categoria === 'equipamento' && (
        <EfeitosEquipamento
          itemId={item.id}
          nomeItem={item.nome}
          atributoDano={item.atributo_dano}
          efeitos={item.efeitos}
          textoBonus={item.bonus}
          podeEditar={podeEditarEfeitos}
          aoMudar={aoMudar ?? (() => {})}
        />
      )}
      <DescricaoItem>{item.descricao_md}</DescricaoItem>
    </>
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
  podeApagar = false,
  podeAlternarAtivo = false,
  podeMarcarVisivel = false,
  papel,
  email,
  aoMudar,
  mostrarTitulo = true,
  semEquipamentosAtivos = false,
  icone = 'equipamento',
}: {
  personagemId: string;
  // Criação e reivindicação (jogador na própria ficha).
  podeEditar?: boolean;
  // Transferência para outro PC (jogador, spec 6.4).
  podeTransferir?: boolean;
  // Retirada para o armazém (só o mestre, spec 6.5).
  podeRetirar?: boolean;
  // "Apagar" do jogador na própria ficha: o item volta ao armazém (F17.5).
  podeApagar?: boolean;
  // Ativar/desativar (spec 6.6): dono da ficha ou mestre.
  podeAlternarAtivo?: boolean;
  // Flag "visível ao jogador" por item (spec 6.7): só mestre em NPC.
  podeMarcarVisivel?: boolean;
  // Editor de imagem do item (spec 6.8): quem pode alterar a ficha.
  papel?: Papel;
  email?: string;
  aoMudar?: () => void;
  // Falso dentro de um painel da grade, que já mostra o título "Itens".
  mostrarTitulo?: boolean;
  // Verdadeiro na sub-aba Itens da ficha: os equipamentos ativos ficam no
  // painel Equipamentos, logo acima, e não se repetem aqui.
  semEquipamentosAtivos?: boolean;
  // Na ficha, a armadura; a aba Itens do menu passa "itens", o baú (F16.12).
  icone?: 'itens' | 'equipamento';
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

  // Só busca: usado também pelos avisos de outras instâncias do mesmo PC.
  const buscar = useCallback(() => {
    buscarItensFicha(personagemId)
      .then(setItens)
      .catch((falha: unknown) =>
        setErro(falha instanceof Error ? falha.message : String(falha)),
      );
  }, [personagemId]);

  // Após uma ação: busca e avisa as outras instâncias (ex.: Equipamentos, outra aba Itens).
  const carregar = useCallback(() => {
    buscar();
    window.dispatchEvent(new CustomEvent(EVENTO_ITENS_ALTERADOS, { detail: personagemId }));
  }, [buscar, personagemId]);

  // Recebe o aviso de outra instância do mesmo PC e atualiza a própria lista.
  useEffect(() => {
    const aoMudar = (evento: Event) => {
      if ((evento as CustomEvent<string>).detail === personagemId) buscar();
    };
    window.addEventListener(EVENTO_ITENS_ALTERADOS, aoMudar);
    return () => window.removeEventListener(EVENTO_ITENS_ALTERADOS, aoMudar);
  }, [buscar, personagemId]);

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
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar os itens: ${erro}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); buscar(); } }]}
        />
      </section>
    );
  }
  if (!itens) {
    return (
      <section className="aba-itens">
        <EstadoCarregando mensagem="Carregando itens..." />
      </section>
    );
  }

  const lista = semEquipamentosAtivos
    ? itens.filter((item) => !(item.categoria === 'equipamento' && item.ativo))
    : itens;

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
        {podeApagar && <ApagarItemFicha item={item} aoConcluir={carregar} />}
      </>
    );
  }

  return (
    <section className="aba-itens">
      {mostrarTitulo && (
        <h2 className="aba-itens__titulo">
          <IconePixel nome={icone} tamanho={24} />
          Itens
        </h2>
      )}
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
      {lista.length === 0 ? (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome={icone} tamanho={48} />}
          mensagem={podeEditar ? 'Nenhum item. Crie um acima ou reivindique pelo ID.' : 'Nenhum item.'}
        />
      ) : (
        <GradeItens
          itens={lista}
          icone={icone}
          renderizarItem={(item) => (
            <ConteudoItem
              item={item}
              acoes={renderizarAcoes(item)}
              // Efeitos: o mestre e o dono do PC ativo editam (dono, 20/12/2026);
              // quem só vê a ficha (liberada, arquivada) só lê.
              podeEditarEfeitos={podeAlternarAtivo}
              aoMudar={carregar}
              editandoImagem={
                podeAlternarAtivo && papel && email ? (
                  <ImagemItemEditor
                    itemId={item.id}
                    nomeItem={item.nome}
                    temImagem={item.imagem !== null}
                    papel={papel}
                    email={email}
                    aoMudar={carregar}
                  />
                ) : undefined
              }
            />
          )}
        />
      )}
    </section>
  );
}
