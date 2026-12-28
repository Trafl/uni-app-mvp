import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Papel } from '../auth/papel';
import {
  buscarImagensDisponiveis,
  buscarMidiasPorIds,
  criarUrlImagemCompleta,
  criarUrlMiniatura,
  filtrarImagensBiblioteca,
  filtrarImagensPorEtiquetaENome,
  type ImagemBiblioteca,
} from '../imagens/bibliotecaImagens';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { CampoMarkdown } from './CampoMarkdown';
import { DicaMarkdown } from './DicaMarkdown';
import { MarkdownTexto } from './MarkdownTexto';
import {
  detectarComandoImagem,
  dividirSegmentosImagem,
  extrairIdsMidia,
  inserirImagemNoTexto,
  sanitizarLegenda,
  substituirComandoImagem,
  substituirLegendaImagem,
  type ComandoImagemAtivo,
} from './textoImagem';

const RESULTADOS_COMANDO_IMAGEM = 8;

type Props = {
  valor: string;
  onChange: (texto: string) => void;
  email: string;
  papel: Papel;
  rotulo: string;
  nome?: string;
  id?: string;
  desabilitado?: boolean;
  linhas?: number;
  placeholder?: string;
};

type ImagemTexto = {
  id: string;
  nome: string;
};

type UrlMidia = {
  url: string;
  nome: string;
  tipo: string;
};

function mensagemErro(falha: unknown): string {
  return falha instanceof Error ? falha.message : String(falha);
}

function chaveComando(comando: ComandoImagemAtivo): string {
  return `${comando.inicio}|${comando.fim}|${comando.busca}|${comando.etiqueta}|${comando.nome}`;
}

function FiguraImagemTexto({
  legenda,
  indice,
  urlMidia,
  urlsProntas,
  onLegenda,
}: {
  legenda: string;
  indice: number;
  urlMidia: UrlMidia | null | undefined;
  urlsProntas: boolean;
  onLegenda: (indice: number, legenda: string) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(legenda);
  const entradaLegenda = useRef<HTMLInputElement>(null);

  function iniciarEdicao() {
    setRascunho(legenda);
    setEditando(true);
  }

  function confirmar() {
    setEditando(false);
    if (sanitizarLegenda(rascunho) !== legenda) {
      onLegenda(indice, rascunho);
    }
  }

  useEffect(() => {
    if (editando) entradaLegenda.current?.focus();
  }, [editando]);

  return (
    <figure className="editor-texto__figura">
      {!urlsProntas ? (
        <div className="editor-texto__figura-vazia" role="status">Carregando imagem...</div>
      ) : urlMidia ? (
        <img
          className={
            urlMidia.tipo === 'pixel_art'
              ? 'editor-texto__figura-img editor-texto__figura-img--pixel-art'
              : 'editor-texto__figura-img'
          }
          src={urlMidia.url}
          alt={legenda}
          title="Toque para editar a legenda"
          onClick={iniciarEdicao}
        />
      ) : (
        <div className="editor-texto__figura-vazia" role="status">Imagem indisponível</div>
      )}
      {editando ? (
        <input
          ref={entradaLegenda}
          className="editor-texto__legenda-input"
          value={rascunho}
          aria-label="Legenda da imagem"
          placeholder="Legenda da imagem"
          onChange={(evento) => setRascunho(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter') {
              evento.preventDefault();
              confirmar();
            } else if (evento.key === 'Escape') {
              evento.preventDefault();
              setEditando(false);
            }
          }}
          onBlur={confirmar}
        />
      ) : (
        <figcaption>
          <button type="button" className="editor-texto__legenda" onClick={iniciarEdicao}>
            {legenda || <em>Adicionar legenda</em>}
          </button>
        </figcaption>
      )}
    </figure>
  );
}

export function EditorTextoImagem({
  valor,
  onChange,
  email,
  papel,
  rotulo,
  nome,
  id,
  desabilitado = false,
  linhas = 8,
  placeholder,
}: Props) {
  const areaTexto = useRef<HTMLTextAreaElement>(null);
  const posicaoCursor = useRef(0);
  const cursorPendente = useRef<number | null>(null);
  const [comando, setComando] = useState<ComandoImagemAtivo | null>(null);
  const [comandoFechado, setComandoFechado] = useState<string | null>(null);
  const [indiceAtivo, setIndiceAtivo] = useState(0);
  const [imagens, setImagens] = useState<ImagemBiblioteca[] | null>(null);
  const [erroImagens, setErroImagens] = useState<string | null>(null);
  const [tentativaImagens, setTentativaImagens] = useState(0);
  const [miniaturas, setMiniaturas] = useState<Record<string, string | null>>({});
  const [mostrarSeletor, setMostrarSeletor] = useState(false);
  const [urlsMidia, setUrlsMidia] = useState<Record<string, UrlMidia | null>>({});
  const [urlsProntas, setUrlsProntas] = useState(false);
  const [erroMidias, setErroMidias] = useState<string | null>(null);

  const comandoAtivo = comando !== null && comandoFechado !== chaveComando(comando) ? comando : null;

  const segmentos = useMemo(() => dividirSegmentosImagem(valor), [valor]);
  const idsMidia = useMemo(() => extrairIdsMidia(valor), [valor]);
  const chaveIdsMidia = idsMidia.join(',');

  const resultadosComando = useMemo(() => {
    if (!comandoAtivo || !imagens) return [];
    const filtradas = comandoAtivo.etiqueta !== null || comandoAtivo.nome !== null
      ? filtrarImagensPorEtiquetaENome(imagens, comandoAtivo.etiqueta ?? '', comandoAtivo.nome ?? '')
      : filtrarImagensBiblioteca(imagens, comandoAtivo.busca, 'todos', 'recentes');
    return filtradas.slice(0, RESULTADOS_COMANDO_IMAGEM);
  }, [comandoAtivo, imagens]);
  const chaveResultados = resultadosComando.map((imagem) => imagem.id).join(',');

  useEffect(() => {
    if (comandoAtivo === null || imagens !== null) return;
    let ativo = true;
    setErroImagens(null);
    buscarImagensDisponiveis()
      .then((dados) => {
        if (ativo) setImagens(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErroImagens(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [comandoAtivo, imagens, tentativaImagens]);

  useEffect(() => {
    if (chaveResultados === '') {
      setMiniaturas({});
      return;
    }
    let ativo = true;
    Promise.all(
      resultadosComando.map(async (imagem) => {
        try {
          return [imagem.id, await criarUrlMiniatura(imagem)] as const;
        } catch {
          return [imagem.id, null] as const;
        }
      }),
    ).then((pares) => {
      if (ativo) setMiniaturas(Object.fromEntries(pares));
    });
    return () => {
      ativo = false;
    };
  }, [chaveResultados]);

  useEffect(() => {
    setIndiceAtivo(0);
  }, [comandoAtivo?.inicio, comandoAtivo?.fim, comandoAtivo?.busca, chaveResultados]);

  useEffect(() => {
    if (chaveIdsMidia === '') {
      setUrlsMidia({});
      setUrlsProntas(true);
      setErroMidias(null);
      return;
    }
    const ids = chaveIdsMidia.split(',');
    let ativo = true;
    setUrlsProntas(false);
    setErroMidias(null);
    buscarMidiasPorIds(ids)
      .then(async (linhas) => {
        const mapa: Record<string, UrlMidia> = {};
        await Promise.all(
          linhas.map(async (midia) => {
            mapa[midia.id] = {
              url: await criarUrlImagemCompleta(midia),
              nome: midia.nome,
              tipo: midia.tipo,
            };
          }),
        );
        return mapa;
      })
      .then((mapa) => {
        if (!ativo) return;
        setUrlsMidia(mapa);
        setUrlsProntas(true);
      })
      .catch((falha: unknown) => {
        if (!ativo) return;
        setErroMidias(mensagemErro(falha));
        setUrlsProntas(true);
      });
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveIdsMidia]);


  useEffect(() => {
    if (cursorPendente.current === null) return;
    const posicao = cursorPendente.current;
    cursorPendente.current = null;
    const elemento = areaTexto.current;
    elemento?.focus();
    elemento?.setSelectionRange(posicao, posicao);
    posicaoCursor.current = posicao;
  }, [valor]);

  function atualizarComando(campo: HTMLTextAreaElement) {
    posicaoCursor.current = campo.selectionStart;
    setComando(detectarComandoImagem(campo.value, campo.selectionStart));
  }

  function inserirImagem(imagem: ImagemTexto) {
    const resultado = comandoAtivo
      ? substituirComandoImagem(valor, comandoAtivo, imagem.nome, imagem.id)
      : inserirImagemNoTexto(valor, posicaoCursor.current, imagem.nome, imagem.id);
    cursorPendente.current = resultado.cursor;
    onChange(resultado.texto);
    setComando(null);
  }

  function alterarLegenda(indice: number, legenda: string) {
    onChange(substituirLegendaImagem(valor, indice, legenda));
  }

  function aoTeclar(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (comandoAtivo === null) return;
    if (evento.key === 'ArrowDown' && resultadosComando.length > 0) {
      evento.preventDefault();
      setIndiceAtivo((atual) => (atual + 1) % resultadosComando.length);
    } else if (evento.key === 'ArrowUp' && resultadosComando.length > 0) {
      evento.preventDefault();
      setIndiceAtivo((atual) => (atual + resultadosComando.length - 1) % resultadosComando.length);
    } else if (evento.key === 'Enter' && resultadosComando.length > 0) {
      evento.preventDefault();
      const escolhida = resultadosComando[Math.min(indiceAtivo, resultadosComando.length - 1)];
      inserirImagem(escolhida);
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      setComandoFechado(chaveComando(comandoAtivo));
    }
  }

  return (
    <CampoMarkdown
      valor={valor}
      rotulo={rotulo}
      nome={nome}
      id={id}
      dica="Digite /imagem para buscar ou /imagem/etiqueta/nome para filtrar."
      visualizacao={
        <>
          {erroMidias && (
            <p className="mensagem-erro" role="alert">
              Não foi possível carregar as imagens do texto: {erroMidias}
            </p>
          )}
          {segmentos.map((segmento, indice) =>
            segmento.tipo === 'texto' ? (
              <MarkdownTexto className="campo-md__texto-imagem" key={`texto-${indice}`}>
                {segmento.texto}
              </MarkdownTexto>
            ) : (
              <FiguraImagemTexto
                key={`imagem-${segmento.indice}`}
                legenda={segmento.legenda}
                indice={segmento.indice}
                urlMidia={urlsMidia[segmento.midiaId]}
                urlsProntas={urlsProntas}
                onLegenda={alterarLegenda}
              />
            ),
          )}
        </>
      }
    >
      {(campo) => (
        <>
          <textarea
            {...campo}
            ref={areaTexto}
            value={valor}
            rows={linhas}
            disabled={desabilitado}
            placeholder={placeholder}
            onChange={(evento) => {
              posicaoCursor.current = evento.target.selectionStart;
              onChange(evento.target.value);
              atualizarComando(evento.target);
            }}
            onKeyDown={aoTeclar}
            onKeyUp={(evento) => atualizarComando(evento.currentTarget)}
            onClick={(evento) => atualizarComando(evento.currentTarget)}
            onBlur={() => setComando(null)}
          />
          {comandoAtivo && (
            <div className="editor-texto__comando" role="listbox" aria-label="Imagens do comando /imagem">
              {erroImagens ? (
                <div className="mensagem-erro" role="alert">
                  <p>Não foi possível carregar as imagens: {erroImagens}</p>
                  <button
                    className="botao--pequeno"
                    type="button"
                    onClick={() => {
                      setImagens(null);
                      setTentativaImagens((valorAtual) => valorAtual + 1);
                    }}
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : resultadosComando.length === 0 ? (
                <p className="estado-vazio" role="status">
                  {imagens === null ? 'Carregando imagens...' : 'Nenhuma imagem encontrada.'}
                </p>
              ) : (
                <ul className="editor-texto__comando-lista">
                  {resultadosComando.map((imagem, indice) => (
                    <li key={imagem.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={indice === indiceAtivo}
                        className={indice === indiceAtivo ? 'editor-texto__comando-item--ativo' : undefined}
                        onMouseDown={(evento) => evento.preventDefault()}
                        onClick={() => inserirImagem(imagem)}
                      >
                        {miniaturas[imagem.id]
                          ? <img className="editor-texto__comando-miniatura" src={miniaturas[imagem.id] ?? ''} alt="" />
                          : <span className="editor-texto__comando-miniatura editor-texto__comando-miniatura--vazia" aria-hidden="true" />}
                        <span className="editor-texto__comando-nome">{imagem.nome}</span>
                        <span className="editor-texto__comando-etiquetas">{imagem.etiquetas.join(', ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <button
            className="botao--pequeno"
            type="button"
            disabled={desabilitado}
            onClick={() => setMostrarSeletor(true)}
          >
            Inserir imagem
          </button>
          <DicaMarkdown />
          {mostrarSeletor && (
            <div className="editor-texto__seletor">
              <SeletorImagens
                email={email}
                papel={papel}
                onFechar={() => setMostrarSeletor(false)}
                onSelecionar={(imagem) => {
                  inserirImagem(imagem);
                  setMostrarSeletor(false);
                }}
              />
            </div>
          )}
        </>
      )}
    </CampoMarkdown>
  );
}
