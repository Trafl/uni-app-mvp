import { useState, type ReactNode } from 'react';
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
  variante?: 'linha' | 'pills' | 'cartas';
};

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

  const abaAtual = abas.find((a) => a.id === ativa) ?? abas[0];

  const classesBase = [
    'abas',
    `abas--${orientacao}`,
    `abas--${tamanho}`,
    `abas--${variante}`,
  ].join(' ');

  return (
    <div className={classesBase} role="tablist" aria-orientation={orientacao}>
      <nav className="abas__nav" aria-label="Abas">
        {abas.map((aba) => (
          <button
            key={aba.id}
            type="button"
            role="tab"
            id={`aba-${aba.id}`}
            aria-controls={`painel-${aba.id}`}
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
              // CSS custom property for animated indicator position
              ['--aba-ativa-index']: abas.findIndex((a) => a.id === ativa),
            } as React.CSSProperties)}
            aria-hidden="true"
          />
        )}
      </nav>
      <div className="abas__painel" role="tabpanel" id={`painel-${ativa}`} aria-labelledby={`aba-${ativa}`}>
        {abaAtual?.conteudo}
      </div>
    </div>
  );
}

// Componente auxiliar para abas simples (sem estado interno)
export function AbasSimples({ abas, ativa, onMudar, ...rest }: Omit<Props, 'padraoId'> & { ativa: string }) {
  return (
    <div className={`abas abas--simples abas--${rest.orientacao ?? 'horizontal'} abas--${rest.tamanho ?? 'medio'} abas--${rest.variante ?? 'linha'}`} role="tablist">
      <nav className="abas__nav">
        {abas.map((aba) => (
          <button
            key={aba.id}
            type="button"
            role="tab"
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
      <div className="abas__painel" role="tabpanel">
        {abas.find((a) => a.id === ativa)?.conteudo}
      </div>
    </div>
  );
}