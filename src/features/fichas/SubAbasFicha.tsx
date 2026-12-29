import { type ReactNode } from 'react';
import { AbasSimples, type Aba } from '../../ui/Abas';
import { IconePixel } from '../../ui/IconePixel';
import { ABA_FAMILIARES, SUB_ABAS, type AbaFichaId } from './widgets/registro';
import './SubAbasFicha.css';

type Props = {
  subAbaAtiva: AbaFichaId;
  temFamiliares?: boolean;
  onMudarSubAba: (id: string) => void;
  onExpandirTudo?: () => void;
  onRecolherTudo?: () => void;
  temLayoutLiberado?: boolean;
  onToggleLayout?: () => void;
  children: ReactNode;
};

export function SubAbasFicha({
  subAbaAtiva,
  temFamiliares = false,
  onMudarSubAba,
  onExpandirTudo,
  onRecolherTudo,
  temLayoutLiberado,
  onToggleLayout,
  children,
}: Props) {
  const abas: Aba[] = (temFamiliares ? [...SUB_ABAS, ABA_FAMILIARES] : SUB_ABAS).map((s) => ({
    id: s.id,
    rotulo: s.rotulo,
    icone: <IconePixel nome={s.icone} familia={s.id === subAbaAtiva ? 'sol' : 'lua'} tamanho={24} />,
    conteudo: <div className="subabas__painel">{children}</div>,
  }));

  return (
    <div className="subabas-ficha">
      <div className="subabas-ficha__barra">
        <AbasSimples
          abas={abas}
          ativa={subAbaAtiva}
          onMudar={onMudarSubAba}
          variante="pills"
          tamanho="pequeno"
          orientacao="horizontal"
        />

        <div className="subabas-ficha__acoes">
          {onExpandirTudo && (
            <button
              type="button"
              className="botao botao--fantasma botao--pequeno subabas-ficha__botao"
              onClick={onExpandirTudo}
              title="Expandir todas as seções"
            >
              ⤢ Expandir tudo
            </button>
          )}
          {onRecolherTudo && (
            <button
              type="button"
              className="botao botao--fantasma botao--pequeno subabas-ficha__botao"
              onClick={onRecolherTudo}
              title="Recolher todas as seções"
            >
              ⤡ Recolher tudo
            </button>
          )}
          {temLayoutLiberado !== undefined && onToggleLayout && (
            <button
              type="button"
              className={`botao botao--pequeno subabas-ficha__botao subabas-ficha__botao--cadeado ${temLayoutLiberado ? 'botao--primario' : 'botao--secundario'}`}
              onClick={onToggleLayout}
              aria-pressed={temLayoutLiberado}
              aria-label={temLayoutLiberado ? 'Layout liberado' : 'Layout travado'}
              title={temLayoutLiberado ? 'Layout liberado: toque para travar' : 'Layout travado: toque para liberar'}
            >
              <IconePixel nome={temLayoutLiberado ? 'cadeado-aberto' : 'cadeado-fechado'} tamanho={20} />
              <span className="subabas-ficha__cadeado-texto">{temLayoutLiberado ? 'Layout liberado' : 'Layout travado'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}