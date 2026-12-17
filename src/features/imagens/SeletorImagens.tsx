import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { obterPagina } from '../../shared/paginacaoLista';
import type { Papel } from '../auth/papel';
import {
  apagarImagemBiblioteca,
  buscarImagensDisponiveis,
  criarUrlImagemCompleta,
  criarUrlMiniatura,
  filtrarImagensBiblioteca,
  filtrarImagensDaAba,
  type AbaImagens,
  type FiltroTipoImagem,
  type ImagemBiblioteca,
  type OrdemImagens,
} from './bibliotecaImagens';
import { enviarImagemValidada } from './enviarImagemValidada';
import { UploadImagem } from './UploadImagem';

export type ImagemSelecionada = Pick<ImagemBiblioteca, 'id' | 'nome' | 'etiquetas' | 'tipo'> & {
  url: string;
};

type Props = {
  email: string;
  papel: Papel;
  onFechar: () => void;
  onSelecionar: (imagem: ImagemSelecionada) => void;
};

function mensagemErro(falha: unknown): string {
  return falha instanceof Error ? falha.message : String(falha);
}

export function ImagemSelecionadaPreview({ imagem }: { imagem: ImagemSelecionada | null }) {
  if (!imagem) return null;

  const classe = imagem.tipo === 'pixel_art'
    ? 'seletor-imagens__selecionada seletor-imagens__selecionada--pixel-art'
    : 'seletor-imagens__selecionada';

  return (
    <figure className="seletor-imagens__previa">
      <img className={classe} src={imagem.url} alt={imagem.nome} />
      <figcaption role="status">Imagem selecionada: {imagem.nome}</figcaption>
    </figure>
  );
}

export function SeletorImagens({ email, papel, onFechar, onSelecionar }: Props) {
  const [aba, setAba] = useState<AbaImagens | 'enviar'>('biblioteca');
  const [imagens, setImagens] = useState<ImagemBiblioteca[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<FiltroTipoImagem>('todos');
  const [ordem, setOrdem] = useState<OrdemImagens>('recentes');
  const [pagina, setPagina] = useState(1);
  const [miniaturas, setMiniaturas] = useState<Record<string, string>>({});
  const [miniaturasCarregadas, setMiniaturasCarregadas] = useState(false);
  const [erroMiniaturas, setErroMiniaturas] = useState<string | null>(null);
  const [selecionandoId, setSelecionandoId] = useState<string | null>(null);
  const [erroSelecao, setErroSelecao] = useState<string | null>(null);
  const [gerandoMiniaturaId, setGerandoMiniaturaId] = useState<string | null>(null);
  const [erroGeracaoMiniatura, setErroGeracaoMiniatura] = useState<string | null>(null);
  const [apagandoId, setApagandoId] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro(null);
    buscarImagensDisponiveis()
      .then((dados) => {
        if (ativo) setImagens(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [email, tentativa]);

  const imagensDaAba = useMemo(
    () => aba === 'enviar' ? [] : filtrarImagensDaAba(imagens, aba, papel, email),
    [aba, email, imagens, papel],
  );
  const filtradas = useMemo(
    () => filtrarImagensBiblioteca(imagensDaAba, busca, tipo, ordem),
    [busca, imagensDaAba, ordem, tipo],
  );
  const resultadoPagina = obterPagina(filtradas, pagina);
  const chaveMiniaturasPagina = JSON.stringify(
    resultadoPagina.itens.map((imagem) => [imagem.id, imagem.caminho_miniatura]),
  );

  useEffect(() => {
    let ativo = true;
    setMiniaturas({});
    setMiniaturasCarregadas(false);
    setErroMiniaturas(null);
    if (resultadoPagina.itens.length === 0) {
      setMiniaturasCarregadas(true);
      return () => {
        ativo = false;
      };
    }

    Promise.all(resultadoPagina.itens.map(async (imagem) => {
      const url = await criarUrlMiniatura(imagem);
      return url ? [imagem.id, url] as const : null;
    }))
      .then((urls) => {
        if (!ativo) return;
        const disponiveis = urls.filter((item): item is readonly [string, string] => item !== null);
        setMiniaturas(Object.fromEntries(disponiveis));
        setMiniaturasCarregadas(true);
      })
      .catch((falha: unknown) => {
        if (!ativo) return;
        setErroMiniaturas(mensagemErro(falha));
        setMiniaturasCarregadas(true);
      });

    return () => {
      ativo = false;
    };
  }, [chaveMiniaturasPagina]);

  useEffect(() => {
    if (pagina !== resultadoPagina.pagina) setPagina(resultadoPagina.pagina);
  }, [pagina, resultadoPagina.pagina]);

  function alterarAba(novaAba: AbaImagens | 'enviar') {
    setAba(novaAba);
    setBusca('');
    setTipo('todos');
    setOrdem('recentes');
    setPagina(1);
    setErroSelecao(null);
  }

  function navegarAbas(evento: KeyboardEvent<HTMLButtonElement>, indiceAtual: number) {
    const abas: (AbaImagens | 'enviar')[] = ['biblioteca', 'minhas', 'enviar'];
    let proximoIndice: number;
    if (evento.key === 'ArrowRight') proximoIndice = (indiceAtual + 1) % abas.length;
    else if (evento.key === 'ArrowLeft') proximoIndice = (indiceAtual + abas.length - 1) % abas.length;
    else if (evento.key === 'Home') proximoIndice = 0;
    else if (evento.key === 'End') proximoIndice = abas.length - 1;
    else return;

    evento.preventDefault();
    evento.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[proximoIndice]
      ?.focus();
    alterarAba(abas[proximoIndice]);
  }

  async function selecionarImagem(imagem: ImagemBiblioteca) {
    setSelecionandoId(imagem.id);
    setErroSelecao(null);
    try {
      const url = await criarUrlImagemCompleta(imagem);
      onSelecionar({
        id: imagem.id,
        nome: imagem.nome,
        etiquetas: imagem.etiquetas,
        tipo: imagem.tipo,
        url,
      });
    } catch (falha: unknown) {
      setErroSelecao(`Não foi possível abrir a imagem: ${mensagemErro(falha)}`);
    } finally {
      setSelecionandoId(null);
    }
  }

  async function gerarMiniatura(imagem: ImagemBiblioteca) {
    setGerandoMiniaturaId(imagem.id);
    setErroGeracaoMiniatura(null);
    try {
      const url = await criarUrlImagemCompleta(imagem);
      const resposta = await fetch(url);
      if (!resposta.ok) {
        throw new Error(`O Storage respondeu com status ${resposta.status}.`);
      }
      const blob = await resposta.blob();
      if (imagem.tipo !== 'pixel_art' && imagem.tipo !== 'ilustracao' && imagem.tipo !== 'retrato') {
        throw new Error('O tipo de imagem salvo não é válido.');
      }
      const id = await enviarImagemValidada({
        blob,
        largura: imagem.largura,
        altura: imagem.altura,
        bytes: blob.size,
        nome: imagem.nome,
        etiquetas: imagem.etiquetas,
        pixel_art_compartilhada: imagem.tipo === 'pixel_art',
        tipo: imagem.tipo,
      });
      if (id !== imagem.id) {
        throw new Error('A miniatura não foi associada à imagem existente.');
      }
      setTentativa((valor) => valor + 1);
    } catch (falha: unknown) {
      setErroGeracaoMiniatura(`Não foi possível gerar a miniatura: ${mensagemErro(falha)}`);
    } finally {
      setGerandoMiniaturaId(null);
    }
  }

  async function apagarImagem(imagem: ImagemBiblioteca) {
    const avisoUso = imagem.usos > 0
      ? ` Ela está em uso em ${imagem.usos} ${imagem.usos === 1 ? 'referência' : 'referências'}; os textos que a usam ficarão sem a imagem.`
      : '';
    if (!window.confirm(`Apagar a imagem "${imagem.nome}" da biblioteca?${avisoUso}`)) return;
    setApagandoId(imagem.id);
    setErroSelecao(null);
    try {
      await apagarImagemBiblioteca(imagem);
      setTentativa((atual) => atual + 1);
    } catch (erro) {
      setErroSelecao(erro instanceof Error ? erro.message : 'Não foi possível apagar a imagem.');
    } finally {
      setApagandoId(null);
    }
  }

  return (
    <main className="app-shell seletor-imagens">
      <header className="app-header seletor-imagens__cabecalho">
        <div>
          <p className="sobretitulo">Imagens</p>
          <h1>Seletor de imagens</h1>
        </div>
        <button type="button" onClick={onFechar}>Fechar</button>
      </header>

      <nav className="seletor-imagens__abas" role="tablist" aria-label="Categorias de imagens">
        <button
          id="aba-biblioteca"
          role="tab"
          aria-selected={aba === 'biblioteca'}
          aria-controls="painel-imagens"
          tabIndex={aba === 'biblioteca' ? 0 : -1}
          type="button"
          onKeyDown={(evento) => navegarAbas(evento, 0)}
          onClick={() => alterarAba('biblioteca')}
        >
          Biblioteca
        </button>
        <button
          id="aba-minhas-imagens"
          role="tab"
          aria-selected={aba === 'minhas'}
          aria-controls="painel-imagens"
          tabIndex={aba === 'minhas' ? 0 : -1}
          type="button"
          onKeyDown={(evento) => navegarAbas(evento, 1)}
          onClick={() => alterarAba('minhas')}
        >
          Minhas imagens
        </button>
        <button
          id="aba-enviar-imagem"
          role="tab"
          aria-selected={aba === 'enviar'}
          aria-controls="painel-imagens"
          tabIndex={aba === 'enviar' ? 0 : -1}
          type="button"
          onKeyDown={(evento) => navegarAbas(evento, 2)}
          onClick={() => alterarAba('enviar')}
        >
          Enviar nova
        </button>
      </nav>

      <section id="painel-imagens" className="seletor-imagens__painel" role="tabpanel" aria-labelledby={`aba-${aba === 'enviar' ? 'enviar-imagem' : aba === 'minhas' ? 'minhas-imagens' : 'biblioteca'}`}>
        {aba === 'enviar' ? (
          <div className="seletor-imagens__envio">
            <h2>Enviar nova imagem</h2>
            <UploadImagem
              ladoMaior={1600}
              onEnviar={async (dados) => {
                await enviarImagemValidada(dados);
                setTentativa((valor) => valor + 1);
              }}
            />
          </div>
        ) : (
          <>
            <p className="texto-suave">
              {papel === 'mestre' && aba === 'biblioteca'
                ? 'Você pode ver todas as imagens da campanha.'
                : aba === 'biblioteca'
                  ? 'Pixel art compartilhada com todos os jogadores.'
                  : papel === 'mestre'
                    ? 'Imagens enviadas por você.'
                    : 'Imagens suas e imagens usadas em conteúdos que você pode ver.'}
            </p>
            <div className="seletor-imagens__filtros">
              <label className="campo">
                <span>Buscar por nome ou etiqueta</span>
                <input
                  type="search"
                  value={busca}
                  onChange={(evento) => {
                    setBusca(evento.target.value);
                    setPagina(1);
                  }}
                />
              </label>
              <label className="campo">
                <span>Tipo</span>
                <select
                  value={tipo}
                  onChange={(evento) => {
                    setTipo(evento.target.value as FiltroTipoImagem);
                    setPagina(1);
                  }}
                >
                  <option value="todos">Todos</option>
                  <option value="pixel_art">Pixel art</option>
                  <option value="ilustracao">Ilustração</option>
                  <option value="retrato">Retrato</option>
                </select>
              </label>
              <label className="campo">
                <span>Ordem</span>
                <select
                  value={ordem}
                  onChange={(evento) => {
                    setOrdem(evento.target.value as OrdemImagens);
                    setPagina(1);
                  }}
                >
                  <option value="recentes">Recentes</option>
                  <option value="mais_usadas">Mais usadas</option>
                </select>
              </label>
            </div>

            {carregando && <p role="status">Carregando imagens...</p>}
            {erro && (
              <div className="mensagem-erro" role="alert">
                <p>Não foi possível carregar as imagens: {erro}</p>
                <button type="button" onClick={() => setTentativa((valor) => valor + 1)}>Tentar novamente</button>
              </div>
            )}
            {erroMiniaturas && <p className="mensagem-erro" role="alert">Não foi possível carregar miniaturas: {erroMiniaturas}</p>}
            {erroSelecao && <p className="mensagem-erro" role="alert">{erroSelecao}</p>}
            {erroGeracaoMiniatura && <p className="mensagem-erro" role="alert">{erroGeracaoMiniatura}</p>}
            {!carregando && !erro && filtradas.length === 0 && (
              <p className="estado-vazio" role="status">
                {imagensDaAba.length === 0 ? 'Nenhuma imagem disponível nesta aba.' : 'Nenhuma imagem corresponde aos filtros.'}
              </p>
            )}
            {!carregando && !erro && filtradas.length > 0 && (
              <>
                <ul className="seletor-imagens__grade" aria-label="Imagens disponíveis">
                  {resultadoPagina.itens.map((imagem) => {
                    const classeMiniatura = imagem.tipo === 'pixel_art'
                      ? 'seletor-imagens__miniatura seletor-imagens__miniatura--pixel-art'
                      : 'seletor-imagens__miniatura';
                    const podeGerarMiniatura = !imagem.caminho_miniatura
                      && (papel === 'mestre' || imagem.enviado_por === email);
                    return (
                      <li key={imagem.id}>
                        <div className="seletor-imagens__cartao">
                          {miniaturas[imagem.id]
                            ? <img className={classeMiniatura} src={miniaturas[imagem.id]} alt="" loading="lazy" />
                            : (
                              <span className="seletor-imagens__miniatura-vazia" aria-hidden="true">
                                {miniaturasCarregadas ? 'Miniatura indisponível' : 'Carregando...'}
                              </span>
                            )}
                          <span className="seletor-imagens__nome">{imagem.nome}</span>
                          <span className="seletor-imagens__etiquetas">{imagem.etiquetas.join(', ')}</span>
                          <span className="seletor-imagens__detalhe">
                            {imagem.tipo.replace('_', ' ')} · {imagem.usos} usos
                          </span>
                          <div className="seletor-imagens__acoes">
                            <button
                              type="button"
                              aria-pressed={selecionandoId === imagem.id}
                              disabled={selecionandoId !== null || gerandoMiniaturaId !== null}
                              onClick={() => void selecionarImagem(imagem)}
                            >
                              {selecionandoId === imagem.id ? 'Abrindo...' : 'Selecionar imagem'}
                            </button>
                            {podeGerarMiniatura && (
                              <button
                                type="button"
                                disabled={selecionandoId !== null || gerandoMiniaturaId !== null}
                                onClick={() => void gerarMiniatura(imagem)}
                              >
                                {gerandoMiniaturaId === imagem.id ? 'Gerando miniatura...' : 'Gerar miniatura'}
                              </button>
                            )}
                            {papel === 'mestre' && (
                              <button
                                type="button"
                                className="seletor-imagens__botao-perigo"
                                disabled={selecionandoId !== null || gerandoMiniaturaId !== null || apagandoId !== null}
                                onClick={() => void apagarImagem(imagem)}
                              >
                                {apagandoId === imagem.id ? 'Apagando...' : 'Apagar imagem'}
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {resultadoPagina.totalPaginas > 1 && (
                  <nav className="seletor-imagens__paginacao" aria-label="Paginação das imagens">
                    <button
                      type="button"
                      disabled={resultadoPagina.pagina === 1}
                      onClick={() => setPagina(resultadoPagina.pagina - 1)}
                    >
                      Anterior
                    </button>
                    <span>Página {resultadoPagina.pagina} de {resultadoPagina.totalPaginas}</span>
                    <button
                      type="button"
                      disabled={resultadoPagina.pagina === resultadoPagina.totalPaginas}
                      onClick={() => setPagina(resultadoPagina.pagina + 1)}
                    >
                      Próxima
                    </button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
