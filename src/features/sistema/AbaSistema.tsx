import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apagarAtalho,
  apagarPdf,
  atualizarAtalho,
  buscarAtalhos,
  buscarPdfs,
  criarAtalho,
  enviarPdf,
  formatarTamanho,
  moverAtalho,
  urlPdf,
  type AtalhoSistema,
  type PdfSistema,
} from './sistema';
import type { Papel } from '../auth/papel';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { manualDoPapel } from './ajuda';
import { baixarBackupZip } from '../backup/zip';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { Secao } from '../../ui/Secao';
import { SecaoAparencia } from '../aparencia/SecaoAparencia';
import { SecaoSobre } from '../atualizacao/SecaoSobre';
import { SecaoNotificacoes } from '../notificacoes/SecaoNotificacoes';
import './Sistema.css';

// F8.3 — aba Sistema de jogo: PDFs do sistema (só o mestre envia/apaga;
// todos abrem) e atalhos de referência (só o mestre edita; todos leem).

// onSair: o botão Sair fica só aqui, no fim da aba Sistema (Mais > Sistema).
export function AbaSistema({ email, papel, onSair }: { email: string; papel: Papel; onSair?: () => void }) {
  const [pdfs, setPdfs] = useState<PdfSistema[]>([]);
  const [atalhos, setAtalhos] = useState<AtalhoSistema[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const mestre = papel === 'mestre';

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [listaPdfs, listaAtalhos] = await Promise.all([buscarPdfs(), buscarAtalhos()]);
      setPdfs(listaPdfs);
      setAtalhos(listaAtalhos);
      setErro('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar o sistema de jogo.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const executar = useCallback(
    async (acao: () => Promise<unknown>) => {
      try {
        await acao();
        await carregar();
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'A ação falhou.');
      }
    },
    [carregar],
  );

  const abrirPdf = useCallback(async (pdf: PdfSistema) => {
    setAbrindo(pdf.id);
    try {
      const url = await urlPdf(pdf);
      window.open(url, '_blank', 'noopener');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível abrir o PDF.');
    } finally {
      setAbrindo(null);
    }
  }, []);

  return (
    <section className="aba-sistema">
      <h2 className="aba-sistema__titulo">
        <IconePixel nome="mais" tamanho={24} />
        Sistema de jogo
      </h2>
      {erro && (
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={erro}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => void carregar() }]}
        />
      )}
      {carregando ? (
        <EstadoCarregando mensagem="Carregando sistema de jogo..." />
      ) : (
        <>
          <SecaoPdfs
            pdfs={pdfs}
            mestre={mestre}
            abrindo={abrindo}
            onAbrir={abrirPdf}
            onEnviar={(arquivo, nome) =>
              executar(() => enviarPdf(arquivo, nome))
            }
            onApagar={(pdf) =>
              executar(async () => {
                if (!window.confirm(`Apagar o PDF "${pdf.nome}"?`)) return;
                await apagarPdf(pdf);
              })
            }
          />
          <SecaoAtalhos
            atalhos={atalhos}
            mestre={mestre}
            onCriar={(dados) => executar(() => criarAtalho(dados))}
            onEditar={(id, dados) => executar(() => atualizarAtalho(id, dados))}
            onApagar={(id) =>
              executar(async () => {
                const atalho = atalhos.find((a) => a.id === id);
                if (!window.confirm(`Apagar o atalho "${atalho?.nome}"?`)) return;
                await apagarAtalho(id);
              })
            }
            onMover={(id, direcao) =>
              executar(() => moverAtalho(id, direcao, atalhos))
            }
          />
          <SecaoBackup papel={papel} />
          <SecaoNotificacoes email={email} papel={papel} />
          <SecaoAparencia />
          <SecaoAjuda papel={papel} />
        </>
      )}
      <SecaoSobre />
      {onSair && (
        <button className="botao--secundario" type="button" onClick={onSair}>Sair</button>
      )}
    </section>
  );
}

// ---------- PDFs ----------

function SecaoPdfs({
  pdfs,
  mestre,
  abrindo,
  onAbrir,
  onEnviar,
  onApagar,
}: {
  pdfs: PdfSistema[];
  mestre: boolean;
  abrindo: string | null;
  onAbrir: (pdf: PdfSistema) => void;
  onEnviar: (arquivo: File, nome: string) => Promise<void>;
  onApagar: (pdf: PdfSistema) => void;
}) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [nome, setNome] = useState('');
  const [enviando, setEnviando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Secao titulo="PDFs do sistema" nivelTitulo={3} className="moldura-joias sistema-secao">
      {mestre && (
        <form
          className="sistema-upload"
          onSubmit={async (evento) => {
            evento.preventDefault();
            if (!arquivo) return;
            setEnviando(true);
            try {
              await onEnviar(arquivo, nome);
              setArquivo(null);
              setNome('');
              if (inputRef.current) inputRef.current.value = '';
            } finally {
              setEnviando(false);
            }
          }}
        >
          <label className="campo">
            <span>Arquivo PDF (até 15 MB)</span>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              required
              onChange={(evento) => setArquivo(evento.target.files?.[0] ?? null)}
            />
          </label>
          <label className="campo">
            <span>Nome de exibição (opcional)</span>
            <input
              type="text"
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              placeholder="Regra do sistema"
            />
          </label>
          <button type="submit" className="botao--primario botao--pequeno" disabled={enviando || !arquivo}>
            {enviando ? 'Enviando...' : 'Enviar PDF'}
          </button>
        </form>
      )}
      {pdfs.length === 0 ? (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="mais" tamanho={48} />}
          mensagem="Nenhum PDF enviado ainda."
        />
      ) : (
        <ul className="sistema-lista">
          {pdfs.map((pdf) => (
            <li key={pdf.id} className="sistema-item">
              <div className="sistema-item__info">
                <strong>{pdf.nome}</strong>
                <span className="texto-suave">
                  {formatarTamanho(pdf.bytes)} ·{' '}
                  {new Date(pdf.enviado_em).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <div className="sistema-item__acoes">
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  disabled={abrindo === pdf.id}
                  onClick={() => onAbrir(pdf)}
                >
                  {abrindo === pdf.id ? 'Abrindo...' : 'Abrir'}
                </button>
                {mestre && (
                  <button
                    type="button"
                    className="botao--secundario botao--pequeno"
                    onClick={() => onApagar(pdf)}
                  >
                    Apagar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Secao>
  );
}

// ---------- Atalhos ----------

function SecaoAtalhos({
  atalhos,
  mestre,
  onCriar,
  onEditar,
  onApagar,
  onMover,
}: {
  atalhos: AtalhoSistema[];
  mestre: boolean;
  onCriar: (dados: { nome: string; link?: string; texto_referencia?: string }) => Promise<void>;
  onEditar: (id: string, dados: { nome: string; link: string | null; texto_referencia: string | null }) => Promise<void>;
  onApagar: (id: string) => void;
  onMover: (id: string, direcao: -1 | 1) => void;
}) {
  const [editando, setEditando] = useState<string | null>(null);

  return (
    <Secao titulo="Atalhos de referência" nivelTitulo={3} className="moldura-joias sistema-secao">
      {atalhos.length === 0 ? (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="mais" tamanho={48} />}
          mensagem="Nenhum atalho cadastrado."
        />
      ) : (
        <ul className="sistema-lista">
          {atalhos.map((atalho, indice) => (
            <li key={atalho.id} className="sistema-item">
              {editando === atalho.id ? (
                <AtalhoForm
                  key={atalho.id}
                  inicial={atalho}
                  rotuloSubmit="Salvar"
                  onCancelar={() => setEditando(null)}
                  onSubmit={async (dados) => {
                    await onEditar(atalho.id, dados);
                    setEditando(null);
                  }}
                />
              ) : (
                <>
                  <div className="sistema-item__info">
                    {atalho.link ? (
                      <a href={atalho.link} target="_blank" rel="noopener noreferrer">
                        {atalho.nome}
                      </a>
                    ) : (
                      <strong>{atalho.nome}</strong>
                    )}
                    {atalho.texto_referencia && (
                      <span className="texto-suave">{atalho.texto_referencia}</span>
                    )}
                  </div>
                  {mestre && (
                    <div className="sistema-item__acoes">
                      <button
                        type="button"
                        className="botao--secundario botao--pequeno"
                        disabled={indice === 0}
                        aria-label={`Subir ${atalho.nome}`}
                        onClick={() => onMover(atalho.id, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="botao--secundario botao--pequeno"
                        disabled={indice === atalhos.length - 1}
                        aria-label={`Descer ${atalho.nome}`}
                        onClick={() => onMover(atalho.id, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="botao--secundario botao--pequeno"
                        onClick={() => setEditando(atalho.id)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="botao--secundario botao--pequeno"
                        onClick={() => onApagar(atalho.id)}
                      >
                        Apagar
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {mestre && (
        <AtalhoForm
          inicial={{ nome: '', link: null, texto_referencia: null }}
          rotuloSubmit="Adicionar atalho"
          onCancelar={() => {}}
          onSubmit={async (dados) => {
            await onCriar({
              nome: dados.nome,
              link: dados.link ?? undefined,
              texto_referencia: dados.texto_referencia ?? undefined,
            });
          }}
        />
      )}
    </Secao>
  );
}

function AtalhoForm({
  inicial,
  rotuloSubmit,
  onSubmit,
  onCancelar,
}: {
  inicial: { nome: string; link: string | null; texto_referencia: string | null };
  rotuloSubmit: string;
  onSubmit: (dados: { nome: string; link: string | null; texto_referencia: string | null }) => Promise<void>;
  onCancelar: () => void;
}) {
  const [nome, setNome] = useState(inicial.nome);
  const [link, setLink] = useState(inicial.link ?? '');
  const [texto, setTexto] = useState(inicial.texto_referencia ?? '');
  const [enviando, setEnviando] = useState(false);

  return (
    <form
      className="sistema-atalho-form"
      onSubmit={async (evento) => {
        evento.preventDefault();
        setEnviando(true);
        try {
          await onSubmit({
            nome,
            link: link || null,
            texto_referencia: texto || null,
          });
          setNome('');
          setLink('');
          setTexto('');
        } finally {
          setEnviando(false);
        }
      }}
    >
      <label className="campo">
        <span>Nome</span>
        <input
          type="text"
          required
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
      </label>
      <label className="campo">
        <span>Link (opcional)</span>
        <input
          type="url"
          value={link}
          onChange={(evento) => setLink(evento.target.value)}
          placeholder="https://..."
        />
      </label>
      <label className="campo">
        <span>Texto de referência (opcional)</span>
        <input
          type="text"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      <div className="sistema-item__acoes">
        <button type="submit" className="botao--primario botao--pequeno" disabled={enviando}>
          {enviando ? 'Salvando...' : rotuloSubmit}
        </button>
        {rotuloSubmit !== 'Adicionar atalho' && (
          <button type="button" className="botao--secundario botao--pequeno" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

// F10 — backup: baixa um ZIP com tudo o que o usuário pode ver
// (o RLS define o escopo: mestre exporta tudo, jogador o seu).
function SecaoBackup({ papel }: { papel: Papel }) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState('');
  const [resumo, setResumo] = useState('');

  const baixar = async () => {
    setGerando(true);
    setErro('');
    setResumo('');
    try {
      const resultado = await baixarBackupZip(papel);
      const partes = [
        `${resultado.backup.dados['personagens']?.length ?? 0} ficha(s)`,
        `${resultado.imagensBaixadas} imagem(ns)`,
      ];
      if (resultado.imagensComErro > 0) {
        partes.push(`${resultado.imagensComErro} imagem(ns) não puderam ser baixadas`);
      }
      setResumo(`Backup gerado: ${partes.join(', ')}.`);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível gerar o backup.');
    } finally {
      setGerando(false);
    }
  };

  return (
    <Secao titulo="Backup" nivelTitulo={3} className="moldura-joias sistema-secao">
      <p className="texto-suave">
        Baixa um arquivo ZIP com tudo o que você pode ver: dados em JSON,
        documentos e conhecimentos em Markdown e a pasta de imagens.
      </p>
      <button
        type="button"
        className="botao--primario"
        disabled={gerando}
        onClick={() => void baixar()}
      >
        {gerando ? 'Gerando backup...' : 'Baixar backup (.zip)'}
      </button>
      {resumo && <p className="texto-suave" role="status">{resumo}</p>}
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
    </Secao>
  );
}

// F8.4 — manual do papel, ao fim da aba Sistema de jogo e ajuda.
function SecaoAjuda({ papel }: { papel: Papel }) {
  const [aberta, setAberta] = useState(false);
  return (
    <Secao ariaLabel="Ajuda" className="moldura-joias sistema-secao">
      <button
        type="button"
        className="botao--secundario"
        onClick={() => setAberta((v) => !v)}
        aria-expanded={aberta}
      >
        {aberta ? 'Ocultar ajuda' : 'Ajuda — manual de uso'}
      </button>
      {aberta && (
        <div className="sistema-ajuda">
          <MarkdownTexto>{manualDoPapel(papel)}</MarkdownTexto>
        </div>
      )}
    </Secao>
  );
}
