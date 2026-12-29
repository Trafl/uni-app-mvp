import { useEffect, useState } from 'react';
import type { Aparencia } from '../features/aparencia/aparencia';
import { escolherCena, type ArteCena } from './cenas';
import type { Destino } from './destinos';
import './Astro.css';
import './FundoAba.css';

// Arte de borda de cada aba (F16.7): a faixa do alto e a peça do fim da página.
// As duas rolam com a página e têm lugar próprio, para nunca passar atrás de texto.
// Com cena pronta, a cena ocupa os dois lugares; sem cena, na era cósmica, ficam
// os planetas; na medieval, só o céu. No modo sóbrio não há arte nenhuma.

export type FundoAba = { tipo: 'cena'; cena: ArteCena } | { tipo: 'planetas' } | null;

export function fundoDaAba(destino: Destino, { era, modoSobrio }: Aparencia): FundoAba {
  if (modoSobrio) return null;
  const cena = escolherCena(destino, era);
  if (cena) return { tipo: 'cena', cena };
  return era === 'cosmico' ? { tipo: 'planetas' } : null;
}

/** Classes do <main>: abrem o espaço da faixa, com o título da aba no pé dela. */
export function classesFaixa(fundo: FundoAba, destino: Destino): string {
  // Na Ficha, o cabeçalho com moldura passa por cima da faixa: nada desce.
  if (!fundo || destino === 'ficha') return '';
  return ` shell__main--faixa shell__main--faixa-${fundo.tipo}`;
}

// A imagem só aparece inteira, com um fade curto.
function Arte({ url, className }: { url: string; className: string }) {
  const [pronta, setPronta] = useState(false);
  useEffect(() => {
    const imagem = new Image();
    imagem.onload = () => setPronta(true);
    imagem.src = url;
    return () => {
      imagem.onload = null;
    };
  }, [url]);
  return pronta ? <div className={className} style={{ backgroundImage: `url("${url}")` }} /> : null;
}

export function FaixaAba({ fundo, destino }: { fundo: FundoAba; destino: Destino }) {
  if (!fundo) return null;
  return (
    <div className={`faixa-aba faixa-aba--${fundo.tipo}`} data-aba={destino} aria-hidden="true">
      {fundo.tipo === 'cena' ? (
        <Arte key={fundo.cena.topo} url={fundo.cena.topo} className="faixa-aba__cena" />
      ) : (
        <>
          <span className="astro astro--anel" />
          <span className="astro astro--ouro" />
          <span className="astro astro--azul" />
        </>
      )}
    </div>
  );
}

export function FimAba({ fundo, destino }: { fundo: FundoAba; destino: Destino }) {
  // No Chat a conversa ocupa a tela inteira: não há fim de página.
  if (!fundo || destino === 'chat') return null;
  if (fundo.tipo === 'cena' && !fundo.cena.canto) return null;
  return (
    <div className={`fim-aba fim-aba--${fundo.tipo}`} aria-hidden="true">
      {fundo.tipo === 'cena' ? (
        <Arte key={fundo.cena.canto!} url={fundo.cena.canto!} className="fim-aba__cena" />
      ) : (
        <>
          <span className="astro astro--lua" />
          <span className="astro astro--violeta" />
        </>
      )}
    </div>
  );
}
