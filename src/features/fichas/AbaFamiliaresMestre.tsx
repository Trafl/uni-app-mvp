import { useEffect, useRef, useState } from 'react';
import { ListaPaginada, LISTA_INICIAL } from '../../shared/ListaPaginada';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { SeletorPcReferencia } from './CorAmeaca';
import { DialogoVinculo, type PedidoVinculo } from './DialogoVinculo';
import {
  desfazerVinculo,
  listarFamiliaresMestre,
  tipoNoVinculo,
  type FamiliarMestre,
} from './familiares';
import { FichaCompleta } from './FichaCompleta';
import { LinhaPersonagem } from './LinhaPersonagem';
import { apagarNpc } from './npcsMestre';
import { CoracoesENota } from './VinculoFicha';
import './Personagens.css';
import './Familiares.css';

type Dados = Awaited<ReturnType<typeof listarFamiliaresMestre>>;

function legendaDe(familiar: FamiliarMestre): string {
  if (familiar.tipo === 'PC') return 'PC: a ficha continua com o jogador dele';
  return familiar.liberadoAoJogador ? 'Liberado ao jogador' : 'Não liberado';
}

// Pílula Familiares do mestre (spec 5.14): todos os ligados, com busca pelo nome
// do familiar e de quem ele está ligado.
export function AbaFamiliaresMestre({ email }: { email: string }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [selecionado, setSelecionado] = useState<FamiliarMestre | null>(null);
  const [pedido, setPedido] = useState<PedidoVinculo | null>(null);
  const [desfazendo, setDesfazendo] = useState<FamiliarMestre | null>(null);
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const [referenciaAmeaca, setReferenciaAmeaca] = useState('');
  const [estadoLista, setEstadoLista] = useState(LISTA_INICIAL);
  // Resultado da ação: recebe o foco, porque a linha usada pode sumir.
  const [aviso, setAviso] = useState<string | null>(null);
  const avisoRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let ativo = true;
    listarFamiliaresMestre()
      .then((lista) => {
        if (!ativo) return;
        setErro(null);
        setDados(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [recarga]);

  useEffect(() => {
    if (aviso) avisoRef.current?.focus();
  }, [aviso]);

  function recarregar() {
    setRecarga((valor) => valor + 1);
  }

  function concluir(mensagem: string) {
    setAviso(mensagem);
    recarregar();
  }

  function abrirPedido(novo: PedidoVinculo) {
    setAviso(null);
    setPedido(novo);
  }

  if (selecionado) {
    return (
      <section className="aba-fichas">
        <button
          type="button"
          className="botao--secundario"
          onClick={() => {
            setSelecionado(null);
            recarregar();
          }}
        >
          Voltar para a lista
        </button>
        <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} />
        <FichaCompleta
          key={selecionado.id}
          personagem={{ id: selecionado.id, nome: selecionado.nome }}
          tipoPersonagem={selecionado.tipo}
          papel="mestre"
          email={email}
          subtitulo={legendaDe(selecionado)}
          morto={!selecionado.ativo}
          referenciaAmeacaId={referenciaAmeaca || undefined}
          acoes={
            // PC se arquiva e se apaga na pílula PCs.
            selecionado.tipo === 'NPC' && (
              <p>
                <button type="button" className="botao--perigo" onClick={() => setApagando(true)}>
                  Apagar NPC
                </button>
              </p>
            )
          }
        />
        <DialogoConfirmacao
          aberto={apagando}
          titulo={`Apagar ${selecionado.nome}?`}
          rotuloConfirmar="Apagar NPC"
          rotuloOcupado="Apagando..."
          onConfirmar={async () => {
            await apagarNpc(selecionado.id);
            setApagando(false);
            setSelecionado(null);
            concluir(`${selecionado.nome} foi apagado.`);
          }}
          onFechar={() => setApagando(false)}
        >
          <p>A ficha inteira some, e isso não pode ser desfeito. Quem está ligado a ele deixa de ser familiar.</p>
        </DialogoConfirmacao>
      </section>
    );
  }

  if (!dados) {
    return (
      <section className="aba-fichas">
        {erro ? (
          <Estado
            tipo="erro"
            titulo=""
            tamanho="pequeno"
            mensagem={`Não foi possível carregar os familiares: ${erro}`}
            acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); recarregar(); } }]}
          />
        ) : (
          <EstadoCarregando mensagem="Carregando familiares..." />
        )}
      </section>
    );
  }

  const { familiares, personagens, vinculos } = dados;

  return (
    <section className="aba-fichas familiares-mestre">
      <div className="aba-fichas__acoes">
        <button
          type="button"
          className="botao--primario"
          aria-haspopup="dialog"
          onClick={() => abrirPedido({ acao: 'novo' })}
        >
          Novo familiar
        </button>
        <button
          type="button"
          className="botao--secundario"
          aria-haspopup="dialog"
          onClick={() => abrirPedido({ acao: 'ligar' })}
        >
          Ligar personagem
        </button>
      </div>
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
      {aviso && (
        <p ref={avisoRef} className="aba-fichas__aviso aba-fichas__aviso--feito" role="status" tabIndex={-1}>
          {aviso}
        </p>
      )}
      <ListaPaginada
        itens={familiares}
        chave={(familiar) => familiar.id}
        estado={estadoLista}
        onMudar={setEstadoLista}
        nome={{ um: 'familiar', varios: 'familiares' }}
        rotuloBusca="Buscar por nome ou por quem está ligado"
        textoExtra={(familiar) => familiar.dono.nome}
        mensagemVazia="Nenhum familiar ainda. Crie um ou ligue um personagem que já existe."
        renderizarItem={(familiar) => (
          <LinhaPersonagem
            personagem={familiar}
            detalhe={
              <>
                ligado a <strong>{familiar.dono.nome}</strong> · {tipoNoVinculo(familiar.dono, vinculos)}
              </>
            }
            rotuloAbrir={`Abrir a ficha de ${familiar.nome}`}
            morto={!familiar.ativo}
            semAmeaca
            onAbrir={() => {
              setAviso(null);
              setSelecionado(familiar);
            }}
            extra={
              <>
                <CoracoesENota afinidade={familiar.afinidade} nota={familiar.nota} />
                <p className="familiares-mestre__legenda">{legendaDe(familiar)}</p>
              </>
            }
            acoes={
              <>
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  aria-label={`Passar o vínculo de ${familiar.nome}`}
                  aria-haspopup="dialog"
                  // Só vivos entram num vínculo novo.
                  disabled={!familiar.ativo}
                  onClick={() => abrirPedido({ acao: 'passar', familiar })}
                >
                  Passar vínculo
                </button>
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  aria-label={`Desfazer o vínculo de ${familiar.nome}`}
                  aria-haspopup="dialog"
                  onClick={() => {
                    setAviso(null);
                    setDesfazendo(familiar);
                  }}
                >
                  Desfazer vínculo
                </button>
              </>
            }
          />
        )}
      />
      {pedido && (
        <DialogoVinculo
          pedido={pedido}
          personagens={personagens}
          vinculos={vinculos}
          onFechar={() => setPedido(null)}
          onConcluir={concluir}
        />
      )}
      {desfazendo && (
        <DialogoConfirmacao
          aberto
          titulo={`Desfazer o vínculo de ${desfazendo.nome}?`}
          rotuloConfirmar="Desfazer vínculo"
          rotuloOcupado="Desfazendo..."
          perigo={false}
          onConfirmar={async () => {
            await desfazerVinculo(desfazendo.id);
            concluir(
              desfazendo.tipo === 'PC'
                ? `${desfazendo.nome} deixou de ser familiar e continua na lista de PCs.`
                : `${desfazendo.nome} voltou para a lista de NPCs.`,
            );
          }}
          onFechar={() => setDesfazendo(null)}
        >
          <p>
            {desfazendo.nome} deixa de ser familiar de {desfazendo.dono.nome}{' '}
            {desfazendo.tipo === 'PC' ? 'e continua na lista de PCs' : 'e volta para a lista de NPCs'}. A relação entre
            os dois continua nas Relações de {desfazendo.dono.nome}.
          </p>
          {[...vinculos.values()].includes(desfazendo.id) && (
            <p>Quem está ligado a {desfazendo.nome} continua ligado.</p>
          )}
        </DialogoConfirmacao>
      )}
    </section>
  );
}
