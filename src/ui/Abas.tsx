import { useRef, useState, type ReactNode } from 'react';
import './Abas.css';

export type Aba = {
  id: string;
  rotulo: string;
  conteudo: ReactNode;
  icone?: ReactNode;
  desabilitada?: boolean;
};

type Props = {
  abas: Aba[];
  onMudar?: (id: string) => void;
  padraoId?: string;
  orientacao?: 'horizontal' | 'vertical';
  tamanho?: 'pequeno' | 'medio' | 'grande';
  // segmento: trilho lilás, para um segundo nível de abas dentro das pílulas (F17.1).
  variante?: 'linha' | 'pills' | 'cartas' | 'segmento';
};

// Padrão ARIA tabs: setas movem o foco e ativam a aba; Home e End vão às pontas.
// Abas desabilitadas são puladas. Compartilhado por Abas e AbasSimples.
function useTeclasAbas(
  abas: Aba[],
  ativa: string,
  orientacao: 'horizontal' | 'vertical',
  mudar: (id: string) => void,
) {
  const botoes = useRef<Array<HTMLButtonElement | null>>([]);

  function handleTeclas(e: React.KeyboardEvent<HTMLElement>) {
    const habilitadas = abas
      .map((a, i) => ({ a, i }))
      .filter(({ a }) => !a.desabilitada);
    if (habilitadas.length === 0) return;
    const atual = habilitadas.findIndex(({ a }) => a.id === ativa);
    const proxima = (() => {
      const avanca = orientacao === 'vertical' ? 'ArrowDown' : 'ArrowRight';
      const volta = orientacao === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
      if (e.key === avanca) return (atual + 1) % habilitadas.length;
      if (e.key === volta) return (atual - 1 + habilitadas.length) % habilitadas.length;
      if (e.key === 'Home') return 0;
      if (e.key === 'End') return habilitadas.length - 1;
      return null;
    })();
    if (proxima === null) return;
    e.preventDefault();
    const destino = habilitadas[proxima];
    mudar(destino.a.id);
    botoes.current[destino.i]?.focus();
  }

  return { botoes, handleTeclas };
}

export function Abas({
  abas,
  onMudar,
  padraoId,
  orientacao = 'horizontal',
  tamanho = 'medio',
  variante = 'linha',
}: Props) {
  const [ativa, setAtiva] = useState(padraoId ?? abas[0]?.id ?? '');

  function handleMudar(id: string) {
    if (abas.find((a) => a.id === id)?.desabilitada) return;
    setAtiva(id);
    onMudar?.(id);
  }

  const { botoes, handleTeclas } = useTeclasAbas(abas, ativa, orientacao, handleMudar);
  const abaAtual = abas.find((a) => a.id === ativa) ?? abas[0];

  const classesBase = [
    'abas',
    `abas--${orientacao}`,
    `abas--${tamanho}`,
    `abas--${variante}`,
  ].join(' ');

  return (
    <div className={classesBase}>
      <div
        className="abas__nav"
        role="tablist"
        aria-orientation={orientacao}
        onKeyDown={handleTeclas}
      >
        {abas.map((aba, i) => (
          <button
            key={aba.id}
            ref={(el) => { botoes.current[i] = el; }}
            type="button"
            role="tab"
            id={`aba-${aba.id}`}
            aria-controls={aba.id === ativa ? `painel-${aba.id}` : undefined}
            aria-selected={aba.id === ativa}
            aria-disabled={aba.desabilitada}
            tabIndex={aba.id === ativa ? 0 : -1}
            className={[
              'abas__botao',
              aba.id === ativa ? 'abas__botao--ativa' : '',
              aba.desabilitada ? 'abas__botao--desabilitada' : '',
            ].join(' ')}
            onClick={() => handleMudar(aba.id)}
            disabled={aba.desabilitada}
          >
            {aba.icone && <span className="abas__icone" aria-hidden="true">{aba.icone}</span>}
            <span className="abas__rotulo">{aba.rotulo}</span>
          </button>
        ))}
        {variante === 'linha' && (
          <span
            className="abas__indicador"
            style={({
              ['--aba-ativa-index']: abas.findIndex((a) => a.id === ativa),
            } as React.CSSProperties)}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="abas__painel" role="tabpanel" id={`painel-${ativa}`} aria-labelledby={`aba-${ativa}`}>
        {abaAtual?.conteudo}
      </div>
    </div>
  );
}

export function AbasSimples({ abas, ativa, onMudar, ...rest }: Omit<Props, 'padraoId'> & { ativa: string }) {
  const { botoes, handleTeclas } = useTeclasAbas(abas, ativa, rest.orientacao ?? 'horizontal', (id) => onMudar?.(id));

  return (
    <div className={`abas abas--simples abas--${rest.orientacao ?? 'horizontal'} abas--${rest.tamanho ?? 'medio'} abas--${rest.variante ?? 'linha'}`}>
      <nav
        className="abas__nav"
        role="tablist"
        aria-orientation={rest.orientacao ?? 'horizontal'}
        onKeyDown={handleTeclas}
      >
        {abas.map((aba, i) => (
          <button
            key={aba.id}
            ref={(el) => { botoes.current[i] = el; }}
            type="button"
            role="tab"
            id={`aba-${aba.id}`}
            aria-controls={aba.id === ativa ? `painel-${aba.id}` : undefined}
            aria-selected={aba.id === ativa}
            aria-disabled={aba.desabilitada}
            tabIndex={aba.id === ativa ? 0 : -1}
            className={[
              'abas__botao',
              aba.id === ativa ? 'abas__botao--ativa' : '',
              aba.desabilitada ? 'abas__botao--desabilitada' : '',
            ].join(' ')}
            onClick={() => onMudar?.(aba.id)}
            disabled={aba.desabilitada}
          >
            {aba.icone && <span className="abas__icone" aria-hidden="true">{aba.icone}</span>}
            <span className="abas__rotulo">{aba.rotulo}</span>
          </button>
        ))}
      </nav>
      <div className="abas__painel" role="tabpanel" id={`painel-${ativa}`} aria-labelledby={`aba-${ativa}`}>
        {abas.find((a) => a.id === ativa)?.conteudo}
      </div>
    </div>
  );
}