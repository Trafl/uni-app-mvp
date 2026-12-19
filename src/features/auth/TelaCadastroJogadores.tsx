import { useEffect, useState, type FormEvent } from 'react';
import { cadastrarJogador } from './usuariosAutorizados';
import { ImagemSelecionadaPreview, type ImagemSelecionada } from '../imagens/SeletorImagens';
import { buscarEspacoUsadoStorage, formatarEspacoUsado, LIMITE_STORAGE_BYTES } from '../../shared/espacoStorage';
import { buscarPendenciasAbertas, decidirPendenciaItens, rotuloPendencia, type PendenciaMestre } from '../fichas/pendencias';
import { AbaFichasMestre } from '../fichas/AbaFichasMestre';
import { AbaNpcsMestre } from '../fichas/AbaNpcsMestre';
import { AbaArmazemMestre } from '../itens/AbaArmazemMestre';
import { AbaLoreMestre } from '../lore/AbaLoreMestre';
import { AbaGuiaMestre } from '../guia/AbaGuiaMestre';
import { AbaSistema } from '../sistema/AbaSistema';
import { AbaChat } from '../chat/AbaChat';
import { OuvinteChat } from '../chat/OuvinteChat';
import { AvisosMestre } from '../fichas/AvisosMestre';
import { BotaoAjudaAba } from '../ajuda/BotaoAjuda';
import type { ChaveGuiaAba } from '../ajuda/guias';
import type { DestinoMestre } from '../../ui/Shell';
import { AbasSimples, type Aba } from '../../ui/Abas';

const GUIA_POR_DESTINO: Record<DestinoMestre, ChaveGuiaAba> = {
  fichas: 'fichas',
  lore: 'lore',
  chat: 'chat',
  guia: 'guia',
  armazem: 'armazem',
  sistema: 'sistema',
} as const satisfies Record<DestinoMestre, ChaveGuiaAba>;

// Sub-abas de Fichas (spec de interface 4.1: "Fichas, com NPCs dentro").
// O cadastro de jogadores também fica aqui (decisão do dono, 19/12/2026).
type SubAbaFichas = 'fichas-pcs' | 'fichas-npcs' | 'fichas-jogadores';

const GUIA_POR_SUBABA: Record<SubAbaFichas, ChaveGuiaAba> = {
  'fichas-pcs': 'fichas',
  'fichas-npcs': 'npcs',
  'fichas-jogadores': 'jogadores',
};

type Props = {
  email: string;
  destinoAtual: DestinoMestre;
  onNavegar: (destino: DestinoMestre) => void;
  onSair: () => void;
  onAbrirImagens: () => void;
  imagemSelecionada: ImagemSelecionada | null;
};

export function TelaCadastroJogadores({
  email,
  destinoAtual,
  onNavegar: _onNavegar,
  onSair,
  onAbrirImagens,
  imagemSelecionada,
}: Props) {
  const [emailCampo, setEmailCampo] = useState('');
  const [cadastrando, setCadastrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [espacoUsado, setEspacoUsado] = useState<number | null>(null);
  const [pendencias, setPendencias] = useState<PendenciaMestre[]>([]);
  const [subAbaFichas, setSubAbaFichas] = useState<SubAbaFichas>('fichas-pcs');

  function recarregarPendencias() {
    buscarPendenciasAbertas()
      .then(setPendencias)
      .catch(() => setPendencias([]));
  }

  async function handleDecidirPendencia(
    pendencia: PendenciaMestre,
    decisao: 'retirar' | 'deixar',
  ) {
    try {
      await decidirPendenciaItens(pendencia.id, decisao);
    } catch {
      // A pendência pode ter sido decidida em outra aba; a lista recarrega.
    } finally {
      recarregarPendencias();
    }
  }

  useEffect(() => {
    let ativo = true;
    buscarEspacoUsadoStorage()
      .then((bytes) => {
        if (ativo) setEspacoUsado(bytes);
      })
      .catch(() => {
        if (ativo) setEspacoUsado(null);
      });
    buscarPendenciasAbertas()
      .then((lista) => {
        if (ativo) setPendencias(lista);
      })
      .catch(() => {
        if (ativo) setPendencias([]);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function handleCadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSucesso(null);
    setCadastrando(true);
    try {
      const emailCadastrado = await cadastrarJogador(emailCampo);
      setEmailCampo('');
      setSucesso(`${emailCadastrado} cadastrado como jogador. A pessoa já pode entrar com essa conta Google.`);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setCadastrando(false);
    }
  }

  function renderConteudo() {
    switch (destinoAtual) {
      case 'chat':
        return <AbaChat email={email} />;
      case 'sistema':
        return <AbaSistema papel="mestre" onSair={onSair} />;
      case 'lore':
        return <AbaLoreMestre email={email} />;
      case 'guia':
        return <AbaGuiaMestre email={email} />;
      case 'armazem':
        return <AbaArmazemMestre email={email} />;
      case 'fichas':
      default:
        return (
          <>
            {imagemSelecionada && (
              <section className="seletor-imagens__resultado">
                <h2>Prévia temporária</h2>
                <p>Esta imagem ainda não está vinculada a um conteúdo.</p>
                <ImagemSelecionadaPreview imagem={imagemSelecionada} />
                <button type="button" onClick={onAbrirImagens}>Escolher outra imagem</button>
              </section>
            )}
            {espacoUsado !== null && (
              <section className="espaco-storage" aria-label="Espaço usado do armazenamento">
                <p className="espaco-storage__rotulo">{formatarEspacoUsado(espacoUsado)}</p>
                <div
                  className="espaco-storage__barra"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={LIMITE_STORAGE_BYTES}
                  aria-valuenow={espacoUsado}
                  aria-label="Espaço usado do armazenamento"
                >
                  <div
                    className="espaco-storage__preenchimento"
                    style={{ width: `${Math.min(100, (espacoUsado / LIMITE_STORAGE_BYTES) * 100)}%` }}
                  />
                </div>
              </section>
            )}
            {pendencias.length > 0 && (
              <section className="pendencias-mestre" aria-label="Pendências do mestre">
                <h2>Pendências</h2>
                <ul>
                  {pendencias.map((pendencia) => (
                    <li key={pendencia.id}>
                      {rotuloPendencia(pendencia.tipo)}: {pendencia.personagemNome}
                      {pendencia.tipo === 'itens_pc_arquivado' && (
                        <>
                          {' — '}
                          {pendencia.quantidadeItens === 1
                            ? '1 item'
                            : `${pendencia.quantidadeItens} itens`}
                          {' na ficha arquivada. '}
                          <button
                            type="button"
                            className="botao--secundario botao--pequeno"
                            onClick={() => handleDecidirPendencia(pendencia, 'retirar')}
                          >
                            Retirar para o armazém
                          </button>{' '}
                          <button
                            type="button"
                            className="botao--secundario botao--pequeno"
                            onClick={() => handleDecidirPendencia(pendencia, 'deixar')}
                          >
                            Deixar com o personagem
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <AvisosMestre />
            <AbasSimples
              abas={abasFichas}
              ativa={subAbaFichas}
              onMudar={(id) => setSubAbaFichas(id as SubAbaFichas)}
              variante="pills"
            />
          </>
        );
    }
  }

  const abasFichas: Aba[] = [
    {
      id: 'fichas-pcs',
      rotulo: 'PCs',
      conteudo: <AbaFichasMestre email={email} onAlteracao={recarregarPendencias} />,
    },
    {
      id: 'fichas-npcs',
      rotulo: 'NPCs',
      conteudo: <AbaNpcsMestre email={email} />,
    },
    {
      id: 'fichas-jogadores',
      // "Contas": cadastro dos e-mails dos jogadores (não confundir com a aba PCs).
      rotulo: 'Contas',
      conteudo: (
        <section className="cadastro-jogadores">
          <p>Informe o e-mail usado na conta Google. O papel será Jogador.</p>
          <form onSubmit={handleCadastrar}>
            <label className="campo" htmlFor="email-jogador">
              <span>E-mail do jogador</span>
              <input
                id="email-jogador"
                type="email"
                autoComplete="email"
                required
                value={emailCampo}
                onChange={(evento) => setEmailCampo(evento.target.value)}
              />
            </label>
            <button className="botao--primario" type="submit" disabled={cadastrando}>
              {cadastrando ? 'Cadastrando...' : 'Cadastrar jogador'}
            </button>
            {erro && <p role="alert">{erro}</p>}
            {sucesso && <p role="status">{sucesso}</p>}
          </form>
        </section>
      ),
    },
  ];

  const guiaAtual =
    destinoAtual === 'fichas' ? GUIA_POR_SUBABA[subAbaFichas] : GUIA_POR_DESTINO[destinoAtual];

  return (
    <>
      <OuvinteChat email={email} />
      <div className="ajuda-aba__topo">
        <BotaoAjudaAba guia={guiaAtual ?? 'fichas'} />
      </div>
      {renderConteudo()}
    </>
  );
}