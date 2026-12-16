import { useState, type ReactNode } from 'react';
import { BotaoAjudaSubAba } from '../ajuda/BotaoAjuda';

export type AbaFicha = {
  id: string;
  rotulo: string;
  conteudo: ReactNode;
};

type Props = {
  abas: AbaFicha[];
};

export function AbasFicha({ abas }: Props) {
  const [ativa, setAtiva] = useState(abas[0]?.id ?? '');
  const abaAtual = abas.find((aba) => aba.id === ativa) ?? abas[0];

  return (
    <div className="abas-ficha">
      <nav className="abas-ficha__nav" aria-label="Abas da ficha">
        {abas.map((aba) => (
          <button
            key={aba.id}
            type="button"
            className={`abas-ficha__botao${aba.id === abaAtual?.id ? ' abas-ficha__botao--ativa' : ''}`}
            aria-current={aba.id === abaAtual?.id ? 'page' : undefined}
            onClick={() => setAtiva(aba.id)}
          >
            {aba.rotulo}
          </button>
        ))}
      </nav>
      <div className="abas-ficha__painel">
        {abaAtual && (
          <div className="abas-ficha__ajuda">
            <BotaoAjudaSubAba abaId={abaAtual.id} />
          </div>
        )}
        {abaAtual?.conteudo}
      </div>
    </div>
  );
}
