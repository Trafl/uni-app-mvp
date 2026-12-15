import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type TextareaHTMLAttributes,
} from 'react';
import {
  buscarAlvosLink,
  buscarNoIndice,
  markdownDoLink,
  type AlvoLink,
} from './links';

// Comando `/` dos links (spec 7.8, F6.4): ao digitar `/` no texto, abre uma
// busca sobre o índice local de alvos (nós da lore com caminho, NPCs, PCs e
// itens — tudo já filtrado pelo RLS). Setas + Enter inserem; no celular a
// lista aparece logo abaixo do campo. O link gravado é `[Rótulo](esquema:ID)`,
// referência interna que não quebra ao mover o nó.

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  indice?: AlvoLink[];
};

const ETIQUETA_ESQUEMA = { lore: 'Lore', personagem: 'Personagem', item: 'Item' } as const;

// Handle imperativo: permite inserir markdown (ex.: imagem `midia:ID`) na
// posição do cursor sem passar pelo fluxo do comando `/`.
export type ComandoLinkHandle = {
  inserirMarkdown: (markdown: string) => void;
};

export const ComandoLink = forwardRef<ComandoLinkHandle, Props>(function ComandoLink(
  { value, onChange, indice: indicePronto, ...props },
  refImperativo,
) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [indice, setIndice] = useState<AlvoLink[] | null>(indicePronto ?? null);
  const [aberto, setAberto] = useState(false);
  const [inicio, setInicio] = useState(-1);
  const [consulta, setConsulta] = useState('');
  const [destaque, setDestaque] = useState(0);
  const [resultados, setResultados] = useState<AlvoLink[]>([]);

  const texto = typeof value === 'string' ? value : '';

  const carregarIndice = useCallback(async () => {
    if (indice !== null) return;
    try {
      setIndice(await buscarAlvosLink());
    } catch {
      setIndice([]);
    }
  }, [indice]);

  // Recalcula se o `/` que abriu a busca ainda está antes do cursor.
  const sincronizar = useCallback(
    (novoTexto: string, posicaoCursor: number, inicioBusca: number) => {
      if (inicioBusca < 0 || posicaoCursor <= inicioBusca) {
        setAberto(false);
        setInicio(-1);
        return;
      }
      const consultaAtual = novoTexto.slice(inicioBusca + 1, posicaoCursor);
      // Fecha se a consulta "vazar" para outra linha ou fechar colchete.
      if (/[\]\n]/.test(consultaAtual)) {
        setAberto(false);
        setInicio(-1);
        return;
      }
      setConsulta(consultaAtual);
      setDestaque(0);
      setAberto(true);
    },
    [],
  );

  // Resultados seguem a consulta e o índice (que pode carregar depois).
  useEffect(() => {
    if (aberto) {
      setResultados(buscarNoIndice(indice ?? [], consulta));
      setDestaque(0);
    }
  }, [aberto, consulta, indice]);

  function aoMudar(evento: React.ChangeEvent<HTMLTextAreaElement>) {
    const novoTexto = evento.target.value;
    const cursor = evento.target.selectionStart ?? novoTexto.length;
    onChange?.(evento);

    // Procura o último `/` antes do cursor, em fronteira de palavra. A
    // consulta pode ter espaços ("/reino de br"), então o limite é a
    // quebra de linha, o fecha-colchete ou ~100 caracteres.
    let inicioNova = -1;
    const limite = Math.max(0, cursor - 100);
    for (let i = cursor - 1; i >= limite; i--) {
      const ch = novoTexto[i];
      if (ch === '\n' || ch === ']') break;
      if (ch === '/') {
        const anterior = i === 0 ? ' ' : novoTexto[i - 1];
        if (/\s/.test(anterior) || /[(\[]/.test(anterior)) {
          inicioNova = i;
        }
        break;
      }
    }

    if (inicioNova >= 0) {
      void carregarIndice();
      setInicio(inicioNova);
      sincronizar(novoTexto, cursor, inicioNova);
    } else {
      setAberto(false);
      setInicio(-1);
    }
  }

  function inserir(alvo: AlvoLink) {
    if (inicio < 0) return;
    const cursor = ref.current?.selectionStart ?? texto.length;
    const markdown = markdownDoLink(alvo);
    const novoTexto = `${texto.slice(0, inicio)}${markdown} ${texto.slice(cursor)}`;
    const novaPosicao = inicio + markdown.length + 1;
    const evento = {
      target: { value: novoTexto },
    } as React.ChangeEvent<HTMLTextAreaElement>;
    onChange?.(evento);
    setAberto(false);
    setInicio(-1);
    // Reposiciona o cursor depois do link inserido.
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(novaPosicao, novaPosicao);
    });
  }

  function aoTeclar(evento: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!aberto || resultados.length === 0) return;
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      setDestaque((d) => (d + 1) % resultados.length);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      setDestaque((d) => (d - 1 + resultados.length) % resultados.length);
    } else if (evento.key === 'Enter') {
      evento.preventDefault();
      inserir(resultados[destaque]);
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      setAberto(false);
      setInicio(-1);
    }
  }

  // Fecha ao sair do campo (com folga para o clique na lista registrar).
  function aoSair() {
    setTimeout(() => setAberto(false), 150);
  }

  useImperativeHandle(refImperativo, () => ({
    inserirMarkdown(markdown: string) {
      const cursor = ref.current?.selectionStart ?? texto.length;
      const novoTexto = `${texto.slice(0, cursor)}${markdown} ${texto.slice(cursor)}`;
      const evento = {
        target: { value: novoTexto },
      } as React.ChangeEvent<HTMLTextAreaElement>;
      onChange?.(evento);
      const novaPosicao = cursor + markdown.length + 1;
      requestAnimationFrame(() => {
        ref.current?.focus();
        ref.current?.setSelectionRange(novaPosicao, novaPosicao);
      });
    },
  }));

  useEffect(() => {
    if (indicePronto) setIndice(indicePronto);
  }, [indicePronto]);

  return (
    <span className="comando-link">
      <textarea
        {...props}
        ref={ref}
        value={value}
        onChange={aoMudar}
        onKeyDown={aoTeclar}
        onBlur={aoSair}
      />
      {aberto && resultados.length > 0 && (
        <span className="comando-link__lista" role="listbox">
          {resultados.map((alvo, i) => (
            <button
              key={`${alvo.esquema}:${alvo.id}`}
              type="button"
              role="option"
              aria-selected={i === destaque}
              className={
                i === destaque
                  ? 'comando-link__item comando-link__item--destaque'
                  : 'comando-link__item'
              }
              // onMouseDown para ganhar do blur do textarea.
              onMouseDown={(evento) => {
                evento.preventDefault();
                inserir(alvo);
              }}
              onMouseEnter={() => setDestaque(i)}
            >
              <strong>
                <span className={`etiqueta-link etiqueta-link--${alvo.esquema}`}>{ETIQUETA_ESQUEMA[alvo.esquema]}</span>
                {alvo.rotulo}
              </strong>
              <small>{alvo.detalhe}</small>
            </button>
          ))}
        </span>
      )}
    </span>
  );
});
