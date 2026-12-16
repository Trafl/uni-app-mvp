import { useState } from 'react';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { GUIA_ABAS, GUIA_SUBABAS_FICHA, type ChaveGuiaAba } from './guias';

// Botão "?" contextual (backlog F11.3): cada aba do app tem um guia
// curto de como usar suas funcionalidades. O painel abre e fecha no
// lugar, sem sair da tela.

function Painel({ children, rotulo }: { children: string; rotulo: string }) {
  return (
    <section className="ajuda-aba" aria-label={rotulo}>
      <MarkdownTexto className="ajuda-aba__texto">{children}</MarkdownTexto>
    </section>
  );
}

export function BotaoAjudaAba({ guia }: { guia: ChaveGuiaAba }) {
  const [aberto, setAberto] = useState(false);
  return (
    <span className="ajuda-aba__wrapper">
      <button
        type="button"
        className="botao-ajuda"
        aria-expanded={aberto}
        aria-label="Ajuda desta aba"
        title="Como usar esta aba"
        onClick={() => setAberto((valor) => !valor)}
      >
        ?
      </button>
      {aberto && <Painel rotulo="Ajuda da aba">{GUIA_ABAS[guia]}</Painel>}
    </span>
  );
}

export function BotaoAjudaTexto({ children, rotulo = 'Ajuda' }: { children: string; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <span className="ajuda-aba__wrapper">
      <button
        type="button"
        className="botao-ajuda"
        aria-expanded={aberto}
        aria-label={rotulo}
        title={rotulo}
        onClick={() => setAberto((valor) => !valor)}
      >
        ?
      </button>
      {aberto && <Painel rotulo={rotulo}>{children}</Painel>}
    </span>
  );
}

// Versão para as sub-abas da ficha: o id da sub-aba escolhe o guia.
export function BotaoAjudaSubAba({ abaId }: { abaId: string }) {
  const guia = GUIA_SUBABAS_FICHA[abaId as keyof typeof GUIA_SUBABAS_FICHA];
  if (!guia) return null;
  return <BotaoAjudaTexto rotulo="Ajuda desta seção">{guia}</BotaoAjudaTexto>;
}
