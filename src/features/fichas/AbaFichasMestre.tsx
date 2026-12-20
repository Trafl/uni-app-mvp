import { useEffect, useState, type FormEvent } from 'react';
import { ImportarFicha } from './ImportarFicha';
import { ListaPaginada } from '../../shared/ListaPaginada';
import { FichaCompleta } from './FichaCompleta';
import { CorAmeacaChip, SeletorPcReferencia } from './CorAmeaca';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { Secao } from '../../ui/Secao';
import './Personagens.css';
import {
  criarPcPara,
  dividirFichasPorAtivo,
  listarFichasPc,
  listarJogadores,
  marcarMortePc,
  type FichaPcResumo,
  type JogadorAutorizado,
} from './fichasMestre';

type Props = {
  email: string;
  onAlteracao: () => void;
};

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

  async function handleMorte() {
    if (!selecionada) return;
    if (!window.confirm(`Marcar ${selecionada.nome} como morto? A ficha será arquivada e ficará somente leitura.`)) return;
    setErro(null);
    try {
      await marcarMortePc(selecionada.id);
      setSelecionada(null);
      recarregar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    }
  }

  if (selecionada) {
    return (
      <section className="aba-fichas">
        <button type="button" className="botao--secundario" onClick={() => setSelecionada(null)}>
          Voltar para a lista
        </button>
        {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
        <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} />
        <FichaCompleta
          key={selecionada.id}
          personagem={{ id: selecionada.id, nome: selecionada.nome }}
          tipoPersonagem="PC"
          papel="mestre"
          email={email}
          subtitulo={`Dono: ${selecionada.donoEmail}${selecionada.ativo ? '' : ' · arquivada'}`}
          referenciaAmeacaId={referenciaAmeaca || undefined}
          acoes={selecionada.ativo ? (
            <p>
              <button type="button" className="botao--perigo" onClick={handleMorte}>
                Marcar como morto
              </button>
            </p>
          ) : undefined}
        />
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

  function renderizarFicha(ficha: FichaPcResumo) {
    return (
      <button type="button" className="ficha-item" onClick={() => setSelecionada(ficha)}>
        <strong>{ficha.nome}</strong>
        <span>{ficha.donoEmail}</span>
        <CorAmeacaChip alvoId={ficha.id} referenciaId={referenciaAmeaca || undefined} />
      </button>
    );
  }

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
      <SeletorPcReferencia valor={referenciaAmeaca} onChange={setReferenciaAmeaca} />
      <Secao titulo="Fichas ativas" nivelTitulo={3} variante="invisivel" className="aba-fichas__grupo">
        <ListaPaginada
          itens={ativas}
          chave={(ficha) => ficha.id}
          renderizarItem={renderizarFicha}
        />
      </Secao>
      <Secao titulo="Fichas arquivadas" nivelTitulo={3} variante="invisivel" className="aba-fichas__grupo">
        <ListaPaginada
          itens={arquivadas}
          chave={(ficha) => ficha.id}
          renderizarItem={renderizarFicha}
        />
      </Secao>
    </section>
  );
}
