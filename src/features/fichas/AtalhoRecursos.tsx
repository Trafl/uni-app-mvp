import { useId, useState } from 'react';
import { IconePixel } from '../../ui/IconePixel';
import { aplicarAjuste, CAMPO_RECURSO, RECURSOS, ROTULO_RECURSO, type RecursoAjuste } from './ajusteRapido';
import type { FichaSistema } from './calculo';
import type { MaximosRecursos } from './useRecursosFicha';
import './CabecalhoFicha.css';

type Props = {
  sistema: FichaSistema;
  maximos: MaximosRecursos;
  gravar: (recurso: RecursoAjuste, valor: number) => Promise<void>;
  /** De quem é, quando há mais de um ajuste na tela (cartões de familiar). */
  de?: string;
  className?: string;
};

const FAMILIA_RECURSO = { hp: 'vida', estamina: 'sol', pm: 'lua' } as const;
const NOME_ICONE = { hp: 'vida', estamina: 'estamina', pm: 'pm' } as const;

// Atalho de Vida, Estamina e PM: cabeçalho da ficha e cartões de familiar.
export function AtalhoRecursos({ sistema, maximos, gravar, de, className = '' }: Props) {
  const [recurso, setRecurso] = useState<RecursoAjuste>('hp');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const idCampo = useId();
  const dono = de ? ` de ${de}` : '';

  async function ajustar(operacao: 'menos' | 'mais') {
    const novo = aplicarAjuste({
      recurso,
      atual: sistema[CAMPO_RECURSO[recurso]],
      maximo: maximos[recurso],
      valor,
      operacao,
    });
    if (novo === null) {
      setValor('');
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await gravar(recurso, novo);
      setValor('');
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className={className} aria-label={de ? `Ajuste rápido de ${de}` : 'Ajuste rápido de recursos'}>
      {!de && <h2 className="visually-hidden">Ajuste rápido</h2>}
      <div className="ajuste-rapido__seletor" role="group" aria-label={`Escolher recurso${dono}`}>
        {RECURSOS.map((opcao) => (
          <button
            key={opcao}
            type="button"
            className={`ajuste-rapido__opcao ${recurso === opcao ? 'ajuste-rapido__opcao--ativa' : ''}`}
            onClick={() => setRecurso(opcao)}
            aria-pressed={recurso === opcao}
          >
            <IconePixel nome={NOME_ICONE[opcao]} familia={FAMILIA_RECURSO[opcao]} tamanho={16} />
            {ROTULO_RECURSO[opcao]}
          </button>
        ))}
      </div>

      <form className="ajuste-rapido__form" onSubmit={(e) => { e.preventDefault(); void ajustar('mais'); }}>
        <label htmlFor={idCampo} className="visually-hidden">Valor do ajuste{dono}</label>
        <input
          id={idCampo}
          type="number"
          inputMode="numeric"
          min="1"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="Valor"
          aria-label={`Valor a adicionar ou subtrair${dono}`}
        />
        <div className="ajuste-rapido__botoes">
          <button
            type="button"
            className="botao botao--perigo ajuste-rapido__botao"
            onClick={() => void ajustar('menos')}
            disabled={salvando || !valor}
            aria-label={`Subtrair ${valor} de ${ROTULO_RECURSO[recurso]}${dono}`}
          >
            −
          </button>
          <button
            type="submit"
            className="botao botao--primario ajuste-rapido__botao"
            disabled={salvando || !valor}
            aria-label={`Adicionar ${valor} a ${ROTULO_RECURSO[recurso]}${dono}`}
          >
            +
          </button>
        </div>
      </form>
      {erro && <p className="ajuste-rapido__erro" role="alert">{erro}</p>}
    </section>
  );
}
