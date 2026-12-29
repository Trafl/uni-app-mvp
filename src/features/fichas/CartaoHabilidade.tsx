import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import {
  ROTULO_RARIDADE,
  textoCurtoProximoNivel,
  type MaestriaFicha,
  type PericiaFicha,
} from './maestriasPericias';
import './CartaoHabilidade.css';

// O card de leitura de maestria e de perícia (spec 5.9; modelo:
// design/modelos/maestrias.html). Sem `onEditar`, quem vê só lê.

type Edicao = { naoSalva?: boolean; onEditar?: () => void };

function Efeito({ texto, nome }: { texto: string; nome: string }) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const [inteiro, setInteiro] = useState(false);
  const [passa, setPassa] = useState(false);

  // O markdown chega depois do primeiro desenho e a largura muda: mede de novo.
  useEffect(() => {
    const elemento = caixa.current;
    if (!elemento || inteiro) return;
    const medir = () => setPassa(elemento.scrollHeight > elemento.clientHeight + 1);
    medir();
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(elemento);
    const conteudo = new MutationObserver(medir);
    conteudo.observe(elemento, { childList: true, subtree: true, characterData: true });
    return () => {
      tamanho.disconnect();
      conteudo.disconnect();
    };
  }, [inteiro, texto]);

  if (texto.trim() === '') return null;
  return (
    <>
      <div
        ref={caixa}
        id={id}
        className={`cartao-habilidade__efeito${inteiro ? '' : ' cartao-habilidade__efeito--curto'}`}
      >
        <MarkdownTexto>{texto}</MarkdownTexto>
      </div>
      {(passa || inteiro) && (
        <button
          type="button"
          className="cartao-habilidade__mais"
          aria-controls={id}
          aria-expanded={inteiro}
          aria-label={`${inteiro ? 'Ver menos' : 'Ver mais'} de ${nome}`}
          onClick={() => setInteiro(!inteiro)}
        >
          {inteiro ? 'Ver menos' : 'Ver mais'}
        </button>
      )}
    </>
  );
}

function BotaoEditar({ nome, onEditar }: { nome: string; onEditar?: () => void }) {
  if (!onEditar) return null;
  return (
    <button
      type="button"
      className="botao--secundario botao--pequeno cartao-habilidade__editar"
      data-foco="editar"
      aria-label={`Editar ${nome}`}
      onClick={onEditar}
    >
      Editar
    </button>
  );
}

function Topo({ nome, nivel, raridade, resumo, acao }: {
  nome: string;
  nivel: number | null;
  raridade: string;
  resumo: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <div className="cartao-habilidade__topo">
      {nivel !== null && (
        <span className={`cartao-habilidade__nivel raridade--${raridade}`}>
          <small>Nível</small> {nivel}
        </span>
      )}
      <div className="cartao-habilidade__titulo">
        <h3 className="cartao-habilidade__nome">{nome}</h3>
        {resumo && <p className="cartao-habilidade__resumo">{resumo}</p>}
      </div>
      {acao}
    </div>
  );
}

const NAO_SALVA = <span className="cartao-habilidade__nao-salva">Mudança não salva</span>;

export function CartaoMaestria({ maestria: m, naoSalva, onEditar }: { maestria: MaestriaFicha } & Edicao) {
  return (
    <article className="cartao-habilidade">
      <Topo
        nome={m.nome}
        nivel={m.nivel}
        raridade={m.raridade}
        resumo={
          <>
            <strong>{m.atributo}</strong>
            <span className={`raridade--${m.raridade}`}>{ROTULO_RARIDADE[m.raridade] ?? m.raridade}</span>
            {m.acoes_extras > 0 && (
              <span className="cartao-habilidade__acoes">
                +{m.acoes_extras} {m.acoes_extras > 1 ? 'ações' : 'ação'} por turno
              </span>
            )}
          </>
        }
      />
      <Efeito texto={m.efeito_md} nome={m.nome} />
      <div className="cartao-habilidade__pe">
        {naoSalva ? NAO_SALVA : (
          <span className="cartao-habilidade__proximo">
            {textoCurtoProximoNivel({
              tipo: m.tipo === 'reset' ? 'reset' : 'aprendizado',
              nivel: m.nivel,
              pontos: m.pontos,
            })}
          </span>
        )}
        <BotaoEditar nome={m.nome} onEditar={onEditar} />
      </div>
    </article>
  );
}

export function CartaoPericia({ pericia: p, naoSalva, onEditar }: { pericia: PericiaFicha } & Edicao) {
  const custo = p.custo.trim();
  return (
    <article className="cartao-habilidade">
      <Topo
        nome={p.nome}
        nivel={p.nivel}
        raridade="comum"
        resumo={
          (p.atributo || custo || naoSalva) && (
            <>
              {p.atributo && <strong>{p.atributo}</strong>}
              {custo && <span>Custo: {custo}</span>}
              {naoSalva && NAO_SALVA}
            </>
          )
        }
        acao={<BotaoEditar nome={p.nome} onEditar={onEditar} />}
      />
      <Efeito texto={p.efeito_md} nome={p.nome} />
    </article>
  );
}

/** O alto do formulário aberto no lugar do card: a alça e o Fechar. */
export function TopoEdicao({ alca, nome, onFechar }: { alca: ReactNode; nome: string; onFechar: () => void }) {
  return (
    <div className="edicao-habilidade__topo">
      {alca}
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        data-foco="fechar"
        aria-label={`Fechar edição de ${nome}`}
        onClick={onFechar}
      >
        Fechar
      </button>
    </div>
  );
}
