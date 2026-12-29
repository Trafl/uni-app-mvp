import { useCallback, useEffect, useState } from 'react';
import { apagarItemDeVez, buscarItensArmazem, type ItemArmazem } from './itens';
import { AcoesItemFicha } from './AcoesItemFicha';
import { FormularioItem } from './FormularioItem';
import { GradeItens } from './GradeItens';
import { ImagemItemEditor } from './ImagemItemEditor';
import { EfeitosEquipamento } from './EfeitosEquipamento';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import './Itens.css';

// Armazém de itens do mestre (spec 5.5/6): itens sem dono. O jogador não vê
// esta aba; o mestre cria aqui e entrega o ID ao jogador (entrega na F4.4).
// A lista usa as mesmas abas Ativos/Inativos, busca e paginação da ficha (F4.9).
export function AbaArmazemMestre({ email }: { email: string }) {
  const [itens, setItens] = useState<ItemArmazem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [apagando, setApagando] = useState<ItemArmazem | null>(null);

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
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar o armazém: ${erro}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); carregar(); } }]}
        />
      </section>
    );
  }
  if (!itens) {
    return (
      <section className="aba-itens">
        <EstadoCarregando mensagem="Carregando armazém..." />
      </section>
    );
  }

  return (
    <section className="aba-itens">
      <h2 className="aba-itens__titulo">
        <IconePixel nome="armazem" tamanho={24} />
        Armazém de itens
      </h2>
      <FormularioItem rotuloBotao="Criar no armazém" aoCriar={carregar} />
      {itens.length === 0 ? (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="armazem" tamanho={48} />}
          mensagem="O armazém está vazio. Crie o primeiro item acima."
        />
      ) : (
        <GradeItens
          itens={itens}
          icone="armazem"
          renderizarItem={(item) => (
            <>
              <h4>
                {item.imagem?.url && (
                  <img className="item-imagem" src={item.imagem.url} alt={item.imagem.nome} />
                )}
                <span className="aba-itens__nome">
                  {item.nome} <code className="item-id">{item.id}</code>
                </span>
                {/* Entregar fica à vista; o resto, no menu "⋯". */}
                <AcoesItemFicha itemId={item.id} modo="entregar" aoConcluir={carregar} />
                <ImagemItemEditor
                  itemId={item.id}
                  nomeItem={item.nome}
                  temImagem={item.imagem !== null}
                  papel="mestre"
                  email={email}
                  aoMudar={carregar}
                  gruposExtras={[
                    {
                      titulo: 'Item',
                      itens: [
                        {
                          rotulo: 'Copiar código',
                          aoEscolher: () => void navigator.clipboard?.writeText(item.id).catch(() => {}),
                        },
                        {
                          rotulo: 'Apagar de vez',
                          perigo: true,
                          aoEscolher: () => setApagando(item),
                        },
                      ],
                    },
                  ]}
                />
              </h4>
              {(item.dado_arma || item.bonus.trim() !== '') && (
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
                  podeEditar
                  aoMudar={carregar}
                />
              )}
            </>
          )}
        />
      )}
      <DialogoConfirmacao
        aberto={apagando !== null}
        titulo={`Apagar ${apagando?.nome} de vez?`}
        rotuloConfirmar="Apagar de vez"
        rotuloOcupado="Apagando..."
        onConfirmar={async () => {
          if (!apagando) return;
          await apagarItemDeVez(apagando.id);
          carregar();
        }}
        onFechar={() => setApagando(null)}
      >
        <p>
          O item some do armazém{apagando?.categoria === 'equipamento' ? ', com os efeitos dele' : ''}, e
          ninguém mais consegue pegar pelo ID <code>{apagando?.id}</code>.
        </p>
        <p className="dialogo__aviso">Não tem volta.</p>
      </DialogoConfirmacao>
    </section>
  );
}
