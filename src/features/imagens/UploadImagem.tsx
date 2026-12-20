import { useEffect, useId, useState, type KeyboardEvent, type FormEvent } from 'react';
import { ajustarImagem, type ImagemAjustada } from './ajustarImagem';
import {
  buscarEtiquetasSugeridas,
  formatarBytes,
  normalizarEtiquetas,
  prepararDadosImagemParaEnvio,
  validarArquivoImagem,
  type DadosImagemParaEnvio,
  type TipoImagemNaoPixel,
} from './imagemUpload';

// Playbook para gerar ícones de item e de personagem em pixel art no estilo do app.
export const CAMINHO_PLAYBOOK_IMAGENS = '/playbook-imagens.md';

type FaixaTamanho = {
  minimo: number;
  maximo: number;
  padrao: number;
  atalhos: readonly number[];
};

type Props = {
  ladoMaior: number;
  onEnviar: (dados: DadosImagemParaEnvio) => Promise<void>;
  tipoImagem?: TipoImagemNaoPixel;
  faixaTamanho?: FaixaTamanho;
};

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

export function UploadImagem({ ladoMaior, onEnviar, tipoImagem = 'ilustracao', faixaTamanho }: Props) {
  const id = useId();
  const [ladoEscolhido, setLadoEscolhido] = useState(faixaTamanho?.padrao ?? ladoMaior);
  const ladoAlvo = faixaTamanho ? ladoEscolhido : ladoMaior;
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [imagem, setImagem] = useState<ImagemAjustada | null>(null);
  const [pixelArt, setPixelArt] = useState(false);
  const [nome, setNome] = useState('');
  const [etiquetaAtual, setEtiquetaAtual] = useState('');
  const [etiquetas, setEtiquetas] = useState<string[]>([]);
  const [sugestoes, setSugestoes] = useState<string[]>([]);
  const [carregandoSugestoes, setCarregandoSugestoes] = useState(true);
  const [carregandoImagem, setCarregandoImagem] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [urlPrevia, setUrlPrevia] = useState<string | null>(null);
  const [erroSugestoes, setErroSugestoes] = useState<string | null>(null);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [erroImagem, setErroImagem] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarEtiquetasSugeridas()
      .then((dados) => {
        if (ativo) setSugestoes(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErroSugestoes(mensagemErro(falha));
      })
      .finally(() => {
        if (ativo) setCarregandoSugestoes(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    let ativo = true;
    setImagem(null);
    setErroImagem(null);

    if (!arquivo) {
      setCarregandoImagem(false);
      return () => {
        ativo = false;
      };
    }

    setCarregandoImagem(true);
    ajustarImagem(arquivo, ladoAlvo, pixelArt)
      .then((dados) => {
        if (ativo) setImagem(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErroImagem(mensagemErro(falha));
      })
      .finally(() => {
        if (ativo) setCarregandoImagem(false);
      });

    return () => {
      ativo = false;
    };
  }, [arquivo, ladoAlvo, pixelArt]);

  useEffect(() => {
    if (!imagem) {
      setUrlPrevia(null);
      return;
    }

    const url = URL.createObjectURL(imagem.blob);
    setUrlPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [imagem]);

  function adicionarEtiqueta(valor: string) {
    const proximas = normalizarEtiquetas([...etiquetas, valor]);
    if (proximas.length === etiquetas.length) {
      setErroEnvio(valor.trim() ? 'Essa etiqueta já foi adicionada.' : 'Informe uma etiqueta.');
      return;
    }
    setEtiquetas(proximas);
    setEtiquetaAtual('');
    setErroEnvio(null);
    setMensagemSucesso(null);
  }

  function tratarTeclaEtiqueta(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'Enter' || evento.key === ',') {
      evento.preventDefault();
      adicionarEtiqueta(etiquetaAtual);
    }
  }

  function removerEtiqueta(etiqueta: string) {
    setEtiquetas((atuais) => atuais.filter((atual) => atual !== etiqueta));
    setErroEnvio(null);
    setMensagemSucesso(null);
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErroEnvio(null);
    setMensagemSucesso(null);

    if (!imagem) {
      setErroEnvio('Selecione uma imagem para enviar.');
      return;
    }

    const etiquetasFinais = normalizarEtiquetas([...etiquetas, etiquetaAtual]);
    const preparacao = prepararDadosImagemParaEnvio(nome, etiquetasFinais, imagem, pixelArt, tipoImagem);
    if (!preparacao.ok) {
      setErroEnvio(preparacao.mensagem);
      return;
    }

    const ladoAtual = Math.max(imagem.largura, imagem.altura);
    if (
      ladoAtual < ladoAlvo &&
      !window.confirm(
        `A imagem tem ${ladoAtual} px no lado maior e pode ficar borrada. Deseja enviá-la mesmo assim?`,
      )
    ) {
      return;
    }

    setEnviando(true);
    try {
      await onEnviar(preparacao.dados);
      setMensagemSucesso('Imagem enviada.');
    } catch (falha: unknown) {
      setErroEnvio(`Não foi possível enviar a imagem: ${mensagemErro(falha)}`);
    } finally {
      setEnviando(false);
    }
  }

  const ladoAtual = imagem ? Math.max(imagem.largura, imagem.altura) : null;
  const idArquivo = `${id}-arquivo`;
  const idNome = `${id}-nome`;
  const idEtiqueta = `${id}-etiqueta`;
  const idSugestoes = `${id}-sugestoes`;

  return (
    <form className="upload-imagem" onSubmit={(evento) => void enviar(evento)}>
      <aside className="upload-imagem__aviso" aria-label="Aviso de formatos e tamanho">
        <strong>Formatos aceitos: JPEG, PNG e WebP.</strong>
        <span>O arquivo original pode ter até 15 MB. GIF animado, SVG e vídeos não são aceitos.</span>
        <span>
          Quer um ícone em pixel art no estilo do app? Baixe o{' '}
          <a href={CAMINHO_PLAYBOOK_IMAGENS} download="playbook-imagens.md">
            playbook de ícones
          </a>{' '}
          e envie para uma IA (Claude, por exemplo) junto com uma imagem ou uma descrição do item ou do personagem.
        </span>
      </aside>

      <label className="campo" htmlFor={idArquivo}>
        <span>Enviar imagem</span>
        <input
          id={idArquivo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={carregandoImagem || enviando}
          onChange={(evento) => {
            const arquivoSelecionado = evento.target.files?.[0] ?? null;
            setArquivo(null);
            setImagem(null);
            setErroArquivo(null);
            setErroImagem(null);
            setErroEnvio(null);
            setMensagemSucesso(null);

            if (!arquivoSelecionado) return;

            const validacao = validarArquivoImagem(arquivoSelecionado);
            if (!validacao.ok) {
              evento.currentTarget.value = '';
              setErroArquivo(validacao.mensagem);
              return;
            }

            setArquivo(arquivoSelecionado);
          }}
        />
      </label>

      {erroArquivo && <p className="mensagem-erro" role="alert">{erroArquivo}</p>}
      {carregandoImagem && <p className="texto-suave" role="status">Ajustando imagem...</p>}
      {erroImagem && <p className="mensagem-erro" role="alert">Não foi possível ajustar a imagem: {erroImagem}</p>}

      {faixaTamanho && arquivo && (
        <fieldset className="upload-imagem__tamanho">
          <legend>Tamanho do lado maior: {ladoAlvo} px</legend>
          <input
            type="range"
            min={faixaTamanho.minimo}
            max={faixaTamanho.maximo}
            step={1}
            value={ladoEscolhido}
            disabled={enviando}
            onChange={(evento) => setLadoEscolhido(Number(evento.target.value))}
            aria-label="Tamanho do lado maior em pixels"
          />
          <div className="upload-imagem__atalhos">
            {faixaTamanho.atalhos.map((atalho) => (
              <button
                key={atalho}
                type="button"
                aria-pressed={ladoEscolhido === atalho}
                disabled={enviando}
                onClick={() => setLadoEscolhido(atalho)}
              >
                {atalho}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {urlPrevia && imagem && (
        <figure className={`upload-imagem__previsualizacao${pixelArt ? ' upload-imagem__previsualizacao--pixel-art' : ''}`}>
          <img src={urlPrevia} alt={nome.trim() || 'Pré-visualização da imagem selecionada'} />
          <figcaption>
            {imagem.largura} × {imagem.altura} px · ~{formatarBytes(imagem.blob.size)}
          </figcaption>
        </figure>
      )}

      {ladoAtual !== null && ladoAtual < ladoAlvo && (
        <p className="upload-imagem__aviso-resolucao" role="status">
          A imagem tem {ladoAtual} px no lado maior, abaixo dos {ladoAlvo} px escolhidos; ela pode ficar borrada.
        </p>
      )}

      <label className="campo" htmlFor={idNome}>
        <span>Nome da imagem</span>
        <input
          id={idNome}
          value={nome}
          disabled={enviando}
          onChange={(evento) => {
            setNome(evento.target.value);
            setErroEnvio(null);
            setMensagemSucesso(null);
          }}
        />
      </label>

      <div className="upload-imagem__etiquetas">
        <label className="campo" htmlFor={idEtiqueta}>
          <span>Etiquetas (adicione pelo menos uma)</span>
          <input
            id={idEtiqueta}
            list={idSugestoes}
            value={etiquetaAtual}
            placeholder="Ex.: cidade"
            disabled={enviando}
            onChange={(evento) => {
              setEtiquetaAtual(evento.target.value);
              setErroEnvio(null);
              setMensagemSucesso(null);
            }}
            onKeyDown={tratarTeclaEtiqueta}
          />
          <datalist id={idSugestoes}>
            {sugestoes.map((etiqueta) => <option key={etiqueta} value={etiqueta} />)}
          </datalist>
        </label>
        <button
          type="button"
          disabled={enviando}
          onClick={() => adicionarEtiqueta(etiquetaAtual)}
        >
          Adicionar etiqueta
        </button>
      </div>
      {carregandoSugestoes && <p className="texto-suave">Carregando sugestões de etiquetas...</p>}
      {erroSugestoes && (
        <p className="mensagem-erro" role="alert">
          Não foi possível carregar sugestões de etiquetas: {erroSugestoes}
        </p>
      )}

      {etiquetas.length > 0 && (
        <ul className="upload-imagem__lista-etiquetas" aria-label="Etiquetas adicionadas">
          {etiquetas.map((etiqueta) => (
            <li key={etiqueta}>
              <button
                type="button"
                aria-label={`Remover etiqueta ${etiqueta}`}
                disabled={enviando}
                onClick={() => removerEtiqueta(etiqueta)}
              >
                {etiqueta} ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="upload-imagem__pixel-art">
        <input
          type="checkbox"
          checked={pixelArt}
          disabled={carregandoImagem || enviando}
          onChange={(evento) => {
            setPixelArt(evento.target.checked);
            setErroEnvio(null);
            setMensagemSucesso(null);
          }}
        />
        <span>Esta imagem é pixel art</span>
      </label>

      {erroEnvio && <p className="mensagem-erro" role="alert">{erroEnvio}</p>}
      {mensagemSucesso && <p className="texto-suave" role="status">{mensagemSucesso}</p>}
      <button
        className="botao--primario"
        type="submit"
        disabled={!imagem || carregandoImagem || enviando}
      >
        {enviando ? 'Enviando imagem...' : 'Enviar imagem'}
      </button>
    </form>
  );
}
