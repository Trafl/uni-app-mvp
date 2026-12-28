import type { ReactNode } from 'react';
import { salvarFichaSistema } from './calculo';
import { CAMPO_RECURSO, type RecursoAjuste } from './ajusteRapido';
import { AtalhoRecursos } from './AtalhoRecursos';
import { useRecursosFicha } from './useRecursosFicha';
import { IconePixel } from '../../ui/IconePixel';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { EstrelasReset } from './EstrelasReset';
import { SeloFaccao } from './SeloFaccao';
import { PilulaRaca } from './PilulaRaca';
import { SeloMorto } from './SeloMorto';
import { AneisRecursos } from './AneisRecursos';
import './CabecalhoFicha.css';

type Props = {
  personagemId: string;
  nome: string;
  tipoPersonagem: 'PC' | 'NPC';
  papel: 'jogador' | 'mestre';
  onRecarregar?: () => void;
  /** Sobe quando a ficha muda em outro lugar (painel salvo, versão restaurada). */
  recarga?: number;
  // Abre o pop-up de ícone e retrato (botão pequeno ao lado do nome).
  onEditarImagens?: () => void;
  /** Botão "Cálculos" (F17.7): só quem é mestre recebe. */
  calculos?: ReactNode;
  /** PC arquivado: selo "Morto" e retrato sem cor (F17.1). */
  morto?: boolean;
  /** Sem ajuste rápido, para quem só lê a ficha. */
  somenteLeitura?: boolean;
  /** Linha "Ligado a Fulano" (spec 5.14). */
  vinculo?: ReactNode;
  /** Poder total e, para o mestre, o nível de ameaça. */
  poder?: ReactNode;
  /** Outro jeito de gravar o ajuste rápido: o jogador, na ficha do familiar. */
  gravarRecurso?: (recurso: RecursoAjuste, valor: number) => Promise<void>;
};

export function CabecalhoFicha({
  personagemId,
  nome,
  tipoPersonagem,
  papel,
  onRecarregar,
  recarga,
  onEditarImagens,
  calculos,
  morto = false,
  somenteLeitura = false,
  vinculo,
  poder,
  gravarRecurso,
}: Props) {
  const { sistema, maximos, erro, definirAtual } = useRecursosFicha(personagemId, recarga);
  const podeEditar =
    !somenteLeitura &&
    (gravarRecurso !== undefined || papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC'));

  async function gravar(recurso: RecursoAjuste, valor: number) {
    if (gravarRecurso) await gravarRecurso(recurso, valor);
    else await salvarFichaSistema(personagemId, { [CAMPO_RECURSO[recurso]]: valor });
    definirAtual(recurso, valor);
    onRecarregar?.();
  }

  if (!sistema || !maximos) {
    return (
      <header className="cabecalho-ficha">
        {erro ? <p role="alert">{erro}</p> : 'Carregando...'}
      </header>
    );
  }

  return (
    <header className="cabecalho-ficha" role="banner">
      <div className={`cabecalho-ficha__retrato${morto ? ' cabecalho-ficha__retrato--morto' : ''}`}>
        <ImagemFichaOuPadrao personagemId={personagemId} papel="retrato" tamanho="grande" />
        {morto && (
          <span className="cabecalho-ficha__caveira">
            <IconePixel nome="caveira" familia="osso" tamanho={48} />
          </span>
        )}
        {onEditarImagens && (
          <button
            type="button"
            className="cabecalho-ficha__imagens"
            aria-label="Trocar ícone e retrato"
            title="Trocar ícone e retrato"
            onClick={onEditarImagens}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="10" r="1.6" />
              <path d="M21 16l-5-5-8 8" />
            </svg>
          </button>
        )}
      </div>

      <div className="cabecalho-ficha__identidade">
        <div className="cabecalho-ficha__nome-linha">
          <h1 className="cabecalho-ficha__nome">{nome}</h1>
          {calculos}
        </div>
        <div className="cabecalho-ficha__detalhes">
          {morto && <SeloMorto />}
          <SeloFaccao faccao={sistema.faccao} />
          <span className="cabecalho-ficha__classe">
            {sistema.classe_tipo === 'fisico' ? 'Físico' : 'Mágico'}
          </span>
          <PilulaRaca raca={sistema.raca} />
          <span className="cabecalho-ficha__nivel">
            Nível {sistema.nivel}
          </span>
          <EstrelasReset resets={sistema.resets} />
        </div>
        {vinculo}
      </div>

      {poder}

      <div className="cabecalho-ficha__recursos">
        <AneisRecursos sistema={sistema} maximos={maximos} />
      </div>

      {podeEditar && (
        <AtalhoRecursos
          className="cabecalho-ficha__ajuste-rapido"
          sistema={sistema}
          maximos={maximos}
          gravar={gravar}
        />
      )}
    </header>
  );
}
