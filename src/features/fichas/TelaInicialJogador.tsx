import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { buscarPcAtivo, criarPc, type PcAtivo } from './pcAtivo';
import { FichaCompleta } from './FichaCompleta';
import { OuvinteChat } from '../chat/OuvinteChat';
import { AvisosJogador } from './AvisosJogador';
import { ProximaSessao } from '../notificacoes/ProximaSessao';
import { ImagemSelecionadaPreview, type ImagemSelecionada } from '../imagens/SeletorImagens';
import type { Papel } from '../auth/papel';
import { BotaoAjudaAba } from '../ajuda/BotaoAjuda';
import type { ChaveGuiaAba } from '../ajuda/guias';
import type { DestinoJogador } from '../../ui/Shell';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { ImportarFicha } from './ImportarFicha';
import './Anotacoes.css';

// Abas fora da Ficha carregam sob demanda (spec de interface: aba inativa não
// monta; UI.10: a ficha abre sem baixar chat, backup, lore etc.).
const AbaItensFicha = lazy(() => import('./AbaItensFicha').then((m) => ({ default: m.AbaItensFicha })));
const AbaConhecimentosFicha = lazy(() => import('./AbaConhecimentosFicha').then((m) => ({ default: m.AbaConhecimentosFicha })));
const AbaRelacoesFicha = lazy(() => import('./AbaRelacoesFicha').then((m) => ({ default: m.AbaRelacoesFicha })));
const AbaPersonagensJogador = lazy(() => import('./AbaPersonagensJogador').then((m) => ({ default: m.AbaPersonagensJogador })));
const AbaFaccoes = lazy(() => import('../faccoes/AbaFaccoes').then((m) => ({ default: m.AbaFaccoes })));
const AbaBiblioteca = lazy(() => import('../imagens/AbaBiblioteca').then((m) => ({ default: m.AbaBiblioteca })));
const AbaSistema = lazy(() => import('../sistema/AbaSistema').then((m) => ({ default: m.AbaSistema })));
const AbaChat = lazy(() => import('../chat/AbaChat').then((m) => ({ default: m.AbaChat })));

const GUIA_POR_DESTINO: Record<DestinoJogador, ChaveGuiaAba> = {
  ficha: 'ficha-jogador',
  itens: 'itens-jogador',
  conhecimentos: 'conhecimentos-jogador',
  chat: 'chat-jogador',
  relacoes: 'relacoes-jogador',
  anotacoes: 'anotacoes-jogador',
  personagens: 'npcs-jogador',
  faccoes: 'faccoes-jogador',
  biblioteca: 'biblioteca-jogador',
  sistema: 'sistema-jogador',
} as const satisfies Record<DestinoJogador, ChaveGuiaAba>;

type EstadoTela =
  | { status: 'carregando' }
  | { status: 'sem_pc' }
  | { status: 'pc_ativo'; personagem: PcAtivo }
  | { status: 'erro'; mensagem: string };

function SemPcParaAba({ titulo, carregando }: { titulo: string; carregando: boolean }) {
  return (
    <section className="destino-vazio">
      <h2>{titulo}</h2>
      <p>
        {carregando ? 'Carregando...' : 'Crie seu personagem na aba Ficha para usar esta área.'}
      </p>
    </section>
  );
}

type Props = {
  email: string;
  papel: Papel;
  destinoAtual: DestinoJogador;
  onNavegar: (destino: DestinoJogador) => void;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
  /** Sobe a cada toque no aviso de familiar (F17.10). */
  pedidoFamiliares?: number;
};

export function TelaInicialJogador({
  email,
  papel,
  destinoAtual,
  onNavegar,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
  pedidoFamiliares,
}: Props) {
  const [estado, setEstado] = useState<EstadoTela>({ status: 'carregando' });
  const [nome, setNome] = useState('');
  const [criando, setCriando] = useState(false);
  const [erroCriacao, setErroCriacao] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setEstado({ status: 'carregando' });
    buscarPcAtivo(email)
      .then((personagem) => {
        if (!ativo) return;
        setEstado(personagem ? { status: 'pc_ativo', personagem } : { status: 'sem_pc' });
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setEstado({
            status: 'erro',
            mensagem: erro instanceof Error ? erro.message : String(erro),
          });
        }
      });

    return () => {
      ativo = false;
    };
  }, [email, tentativa]);

  async function handleCriar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErroCriacao(null);
    setCriando(true);
    try {
      const personagem = await criarPc(email, nome);
      setEstado({ status: 'pc_ativo', personagem });
    } catch (erro: unknown) {
      setErroCriacao(erro instanceof Error ? erro.message : String(erro));
    } finally {
      setCriando(false);
    }
  }

  function renderConteudo() {
    const pcAtivo = estado.status === 'pc_ativo' ? estado.personagem : null;

    switch (destinoAtual) {
      case 'chat':
        return <AbaChat email={email} papel={papel} />;
      case 'sistema':
        return <AbaSistema email={email} papel={papel} onSair={onSair} />;
      case 'personagens':
        return <AbaPersonagensJogador email={email} />;
      case 'faccoes':
        return <AbaFaccoes papel="jogador" email={email} />;
      case 'biblioteca':
        return <AbaBiblioteca papel="jogador" email={email} />;
      case 'conhecimentos':
        if (!pcAtivo) return <SemPcParaAba titulo="Conhecimentos" carregando={estado.status === 'carregando'} />;
        return <AbaConhecimentosFicha personagemId={pcAtivo.id} papel={papel} email={email} />;
      case 'itens':
        if (!pcAtivo) return <SemPcParaAba titulo="Itens" carregando={estado.status === 'carregando'} />;
        return (
          <AbaItensFicha
            icone="itens"
            personagemId={pcAtivo.id}
            podeEditar
            podeTransferir
            podeApagar
            podeAlternarAtivo
            papel={papel}
            email={email}
          />
        );
      case 'relacoes':
        if (!pcAtivo) return <SemPcParaAba titulo="Relações" carregando={estado.status === 'carregando'} />;
        return (
          <AbaRelacoesFicha
            personagemId={pcAtivo.id}
            podeEditar
            email={email}
            nomePersonagem={pcAtivo.nome}
            papel={papel}
          />
        );
      case 'anotacoes':
        return (
          <section className="destino-vazio">
            <h2 className="destino-vazio__titulo">
              <IconePixel nome="anotacoes" tamanho={24} />
              Anotações
            </h2>
            <Estado
              tipo="info"
              titulo=""
              tamanho="pequeno"
              icone={<IconePixel nome="anotacoes" tamanho={48} />}
              mensagem="Em construção. Use a aba Ficha para ver suas anotações."
            />
          </section>
        );
      case 'ficha':
      default:
        return (
          <>
            <ProximaSessao />
            {imagemSelecionada && (
              <section className="seletor-imagens__resultado">
                <h2>Prévia temporária</h2>
                <p>Esta imagem ainda não está vinculada a uma ficha.</p>
                <ImagemSelecionadaPreview imagem={imagemSelecionada} />
                <button type="button" onClick={onAbrirImagens}>Escolher outra imagem</button>
              </section>
            )}
            {estado.status === 'carregando' && <p>Carregando sua ficha...</p>}
            {estado.status === 'erro' && (
              <>
                <p role="alert">Não foi possível carregar sua ficha: {estado.mensagem}</p>
                <button type="button" onClick={() => setTentativa((v) => v + 1)}>Tentar novamente</button>
              </>
            )}
            {estado.status === 'sem_pc' && (
              <>
                <section className="ficha-resumo">
                  <h2>Início</h2>
                  <h3>Crie seu personagem</h3>
                </section>
                <form onSubmit={handleCriar}>
                  <label htmlFor="nome-personagem">Nome do personagem</label>
                  <input
                    id="nome-personagem"
                    type="text"
                    required
                    value={nome}
                    onChange={(evento) => setNome(evento.target.value)}
                  />
                  <button type="submit" disabled={criando}>
                    {criando ? 'Criando ficha...' : 'Criar ficha'}
                  </button>
                  {erroCriacao && <p role="alert">{erroCriacao}</p>}
                </form>
                <section className="ficha-importar-jogador" aria-label="Importar ficha pronta">
                  <p>Já tem a ficha em outro lugar? Importe pelo JSON do playbook.</p>
                  <ImportarFicha emailJogador={email} onImportada={() => setTentativa((v) => v + 1)} />
                </section>
              </>
            )}
            {pcAtivo && (
              <>
                <AvisosJogador pcId={pcAtivo.id} />
                <FichaCompleta
                  personagem={pcAtivo}
                  tipoPersonagem="PC"
                  papel={papel}
                  email={email}
                  pedidoFamiliares={pedidoFamiliares}
                />
              </>
            )}
          </>
        );
    }
  }

  return (
    <>
      <OuvinteChat
        email={email}
        papel={papel}
        chatNaTela={destinoAtual === 'chat'}
        onAbrirChat={() => onNavegar('chat')}
      />
      <div className="ajuda-aba__topo">
        <BotaoAjudaAba guia={GUIA_POR_DESTINO[destinoAtual] ?? 'ficha-jogador'} />
      </div>
      <Suspense fallback={<EstadoCarregando mensagem="Carregando..." />}>{renderConteudo()}</Suspense>
    </>
  );
}