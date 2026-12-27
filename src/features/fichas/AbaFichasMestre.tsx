import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ImportarFicha } from './ImportarFicha';
import { ListaPaginada, LISTA_INICIAL } from '../../shared/ListaPaginada';
import { filtrarPorNome } from '../../shared/paginacaoLista';
import { FichaCompleta } from './FichaCompleta';
import { CartaoArquivoPc, DialogosArquivoPc, type AcaoArquivo, type GrupoFichas, type PedidoArquivo } from './ArquivoPc';
import { SeletorPcReferencia } from './CorAmeaca';
import { LinhaPersonagem } from './LinhaPersonagem';
import { AbasSimples } from '../../ui/Abas';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import './Personagens.css';
import {
  contarItensPc,
  criarPcPara,
  dividirFichasPorAtivo,
  itensNaFicha,
  listarFichasPc,
  listarJogadores,
  type FichaPcResumo,
  type JogadorAutorizado,
} from './fichasMestre';

type Props = {
  email: string;
  onAlteracao: () => void;
};

const ID_GRUPO: Record<GrupoFichas, string> = { ativas: 'pcs-ativas', arquivadas: 'pcs-arquivadas' };

export function AbaFichasMestre({ email, onAlteracao }: Props) {
  const [fichas, setFichas] = useState<FichaPcResumo[] | null>(null);
  const [jogadores, setJogadores] = useState<JogadorAutorizado[]>([]);
  const [selecionada, setSelecionada] = useState<FichaPcResumo | null>(null);
  const [criando, setCriando] = useState(false);
  const [nomeNovo, setNomeNovo] = useState('');
  const [donoNovo, setDonoNovo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [referenciaAmeaca, setReferenciaAmeaca] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  // Uma busca só para as duas abas (F17.1). Ela e a página continuam ao abrir
  // e fechar uma ficha (F17.8); trocar de aba mantém só a busca.
  const [grupo, setGrupo] = useState<GrupoFichas>('ativas');
  const [estadoLista, setEstadoLista] = useState(LISTA_INICIAL);
  const [pedido, setPedido] = useState<PedidoArquivo | null>(null);
  // Resultado de uma ação de arquivo: recebe o foco, porque o botão usado some.
  const [avisoArquivo, setAvisoArquivo] = useState<string | null>(null);
  const avisoArquivoRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (avisoArquivo) avisoArquivoRef.current?.focus();
  }, [avisoArquivo]);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarFichasPc(), listarJogadores()])
      .then(([lista, jogadoresLista]) => {
        if (!ativo) return;
        setFichas(lista);
        setJogadores(jogadoresLista);
        setDonoNovo((atual) => atual || jogadoresLista[0]?.email || '');
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [recarga]);

  function recarregar() {
    setRecarga((valor) => valor + 1);
    onAlteracao();
  }

  async function handleCriar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSalvando(true);
    try {
      const ficha = await criarPcPara(donoNovo, nomeNovo);
      setNomeNovo('');
      setCriando(false);
      recarregar();
      setSelecionada(ficha);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  function mudarGrupo(novo: GrupoFichas) {
    if (novo === grupo) return;
    setGrupo(novo);
    setEstadoLista((atual) => ({ ...atual, pagina: 1 }));
  }

  // Conta os itens na hora: a lista pode estar aberta há um tempo.
  async function pedirArquivo(acao: AcaoArquivo, ficha: FichaPcResumo) {
    setErro(null);
    try {
      setPedido({
        acao,
        ficha: acao === 'desarquivar' ? ficha : { ...ficha, itens: await contarItensPc(ficha.id) },
        pcAtivo: fichas?.find((outra) => outra.ativo && outra.donoEmail === ficha.donoEmail),
      });
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    }
  }

  // Depois da ação, a tela volta para a lista em que a ficha estava.
  function concluirArquivo(grupoDaFicha: GrupoFichas, mensagem: string) {
    if (pedido?.acao === 'apagar' && referenciaAmeaca === pedido.ficha.id) setReferenciaAmeaca('');
    setPedido(null);
    setSelecionada(null);
    mudarGrupo(grupoDaFicha);
    setAviso(null);
    setAvisoArquivo(mensagem);
    recarregar();
  }

  const dialogos = (
    <DialogosArquivoPc pedido={pedido} onFechar={() => setPedido(null)} onConcluir={concluirArquivo} />
  );

  function abrirFicha(ficha: FichaPcResumo) {
    setAvisoArquivo(null);
    setSelecionada(ficha);
  }

  function voltarParaLista() {
    setSelecionada(null);
    // Os itens podem ter mudado com a ficha aberta.
    setRecarga((valor) => valor + 1);
  }

  if (selecionada) {
    return (
      <section className="aba-fichas">
        <button type="button" className="botao--secundario" onClick={voltarParaLista}>
          Voltar para a lista
        </button>
        {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
        <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} recarga={recarga} />
        <FichaCompleta
          key={selecionada.id}
          personagem={{ id: selecionada.id, nome: selecionada.nome }}
          tipoPersonagem="PC"
          papel="mestre"
          email={email}
          subtitulo={`Dono: ${selecionada.donoEmail}`}
          morto={!selecionada.ativo}
          referenciaAmeacaId={referenciaAmeaca || undefined}
          acoes={<CartaoArquivoPc ficha={selecionada} onPedir={(acao) => void pedirArquivo(acao, selecionada)} />}
        />
        {dialogos}
      </section>
    );
  }

  if (fichas === null) {
    return (
      <section className="aba-fichas">
        {erro ? (
          <Estado
            tipo="erro"
            titulo=""
            tamanho="pequeno"
            mensagem={`Não foi possível carregar as fichas: ${erro}`}
            acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); setRecarga((valor) => valor + 1); } }]}
          />
        ) : (
          <EstadoCarregando mensagem="Carregando fichas..." />
        )}
      </section>
    );
  }

  const { ativas, arquivadas } = dividirFichasPorAtivo(fichas);

  const daAba = grupo === 'ativas' ? ativas : arquivadas;
  const doOutroLado = filtrarPorNome(grupo === 'ativas' ? arquivadas : ativas, estadoLista.busca).length;
  const outroGrupo: GrupoFichas = grupo === 'ativas' ? 'arquivadas' : 'ativas';

  function renderizarFicha(ficha: FichaPcResumo) {
    return (
      <LinhaPersonagem
        personagem={ficha}
        detalhe={ficha.donoEmail}
        morto={!ficha.ativo}
        notaMorto={itensNaFicha(ficha.itens)}
        referenciaAmeacaId={referenciaAmeaca || undefined}
        onAbrir={() => abrirFicha(ficha)}
        acoes={ficha.ativo ? undefined : (
          <>
            <button
              type="button"
              className="botao--secundario"
              aria-label={`Desarquivar ${ficha.nome}`}
              aria-haspopup="dialog"
              onClick={() => void pedirArquivo('desarquivar', ficha)}
            >
              Desarquivar
            </button>
            <button
              type="button"
              className="botao--perigo"
              aria-label={`Apagar ${ficha.nome}`}
              aria-haspopup="dialog"
              onClick={() => void pedirArquivo('apagar', ficha)}
            >
              Apagar
            </button>
          </>
        )}
      />
    );
  }

  const lista = (
    <ListaPaginada
      itens={daAba}
      chave={(ficha) => ficha.id}
      renderizarItem={renderizarFicha}
      estado={estadoLista}
      onMudar={setEstadoLista}
      nome={
        grupo === 'ativas'
          ? { um: 'ficha ativa', varios: 'fichas ativas' }
          : { um: 'ficha arquivada', varios: 'fichas arquivadas' }
      }
      mensagemVazia={`Nenhuma ficha ${grupo === 'ativas' ? 'ativa' : 'arquivada'}.`}
      mensagemSemResultado={
        doOutroLado > 0 ? `Nada nas ${grupo}. Há ${doOutroLado} nas ${outroGrupo}.` : undefined
      }
    />
  );

  return (
    <section className="aba-fichas">
      <div className="aba-fichas__acoes">
        <button type="button" className="botao--primario" onClick={() => setCriando((valor) => !valor)}>
          {criando ? 'Cancelar' : 'Nova ficha'}
        </button>
        <ImportarFicha
          onImportada={({ tipo, nome }) => {
            setAviso(tipo === 'PC' ? `PC "${nome}" importado.` : `NPC "${nome}" importado: veja na aba NPCs.`);
            recarregar();
          }}
        />
      </div>
      {aviso && (
        <p className="aba-fichas__aviso" role="status">
          {aviso}
        </p>
      )}
      {criando && (
        <form className="aba-fichas__criar" onSubmit={handleCriar}>
          <label className="campo" htmlFor="ficha-dono">
            <span>Jogador dono da ficha</span>
            <select
              id="ficha-dono"
              required
              value={donoNovo}
              onChange={(evento) => setDonoNovo(evento.target.value)}
            >
              {jogadores.map((jogador) => (
                <option key={jogador.email} value={jogador.email}>{jogador.email}</option>
              ))}
            </select>
          </label>
          <label className="campo" htmlFor="ficha-nome">
            <span>Nome do personagem</span>
            <input
              id="ficha-nome"
              type="text"
              required
              value={nomeNovo}
              onChange={(evento) => setNomeNovo(evento.target.value)}
            />
          </label>
          <button className="botao--primario" type="submit" disabled={salvando || jogadores.length === 0}>
            {salvando ? 'Criando...' : 'Criar ficha'}
          </button>
          {jogadores.length === 0 && <p>Nenhum jogador cadastrado ainda.</p>}
        </form>
      )}
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
      <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} recarga={recarga} />
      {avisoArquivo && (
        <p ref={avisoArquivoRef} className="aba-fichas__aviso aba-fichas__aviso--feito" role="status" tabIndex={-1}>
          {avisoArquivo}
        </p>
      )}
      <AbasSimples
        abas={[
          { id: ID_GRUPO.ativas, rotulo: 'Ativas', conteudo: lista },
          { id: ID_GRUPO.arquivadas, rotulo: 'Arquivadas', conteudo: lista },
        ]}
        ativa={ID_GRUPO[grupo]}
        onMudar={(id) => {
          setAvisoArquivo(null);
          mudarGrupo(id === ID_GRUPO.arquivadas ? 'arquivadas' : 'ativas');
        }}
        variante="segmento"
      />
      {dialogos}
    </section>
  );
}
