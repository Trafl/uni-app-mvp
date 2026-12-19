import { useState, useEffect } from 'react';
import {
  buscarBonus,
  buscarFichaSistema,
  buscarMaestriasResumo,
  formatarInteiro,
  montarVisaoCalculo,
  salvarFichaSistema,
  type FichaSistema,
} from './calculo';
import { buscarAtributos } from './atributos';
import { aplicarAjuste, CAMPO_RECURSO, type RecursoAjuste } from './ajusteRapido';
import { IconePixel } from '../../ui/IconePixel';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { EstrelasReset } from './EstrelasReset';
import { SeloFaccao } from './SeloFaccao';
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
};

type Maximos = Record<RecursoAjuste, number>;

const RECURSOS = ['hp', 'estamina', 'pm'] as const;
const ROTULO_RECURSO: Record<RecursoAjuste, string> = { hp: 'Vida', estamina: 'Estamina', pm: 'PM' };
const FAMILIA_RECURSO = { hp: 'vida', estamina: 'sol', pm: 'lua' } as const;
const NOME_ICONE = { hp: 'vida', estamina: 'estamina', pm: 'pm' } as const;

export function CabecalhoFicha({
  personagemId,
  nome,
  tipoPersonagem,
  papel,
  onRecarregar,
  recarga,
  onEditarImagens,
}: Props) {
  const [sistema, setSistema] = useState<FichaSistema | null>(null);
  const [maximos, setMaximos] = useState<Maximos | null>(null);
  const [recursoAjuste, setRecursoAjuste] = useState<RecursoAjuste>('hp');
  const [valorAjuste, setValorAjuste] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Ficha e máximos (com bônus manuais) pelo cálculo já existente em regras/.
  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarFichaSistema(personagemId),
      buscarAtributos(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
    ])
      .then(([dados, atributos, bonus, maestrias]) => {
        if (!ativo || !dados) return;
        const visao = montarVisaoCalculo({ sistema: dados, atributos, bonus, maestrias });
        const total = (campo: RecursoAjuste) => visao.linhas.find((l) => l.campo === campo)?.total ?? 0;
        setSistema(dados);
        setMaximos({ hp: total('hp'), estamina: total('estamina'), pm: total('pm') });
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga]);

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  async function handleAjusteRapido(operacao: 'menos' | 'mais') {
    if (!sistema || !maximos) return;
    const campo = CAMPO_RECURSO[recursoAjuste];
    const novoValor = aplicarAjuste({
      recurso: recursoAjuste,
      atual: sistema[campo],
      maximo: maximos[recursoAjuste],
      valor: valorAjuste,
      operacao,
    });
    if (novoValor === null) {
      setValorAjuste('');
      return;
    }

    setErro(null);
    setSalvando(true);
    try {
      await salvarFichaSistema(personagemId, { [campo]: novoValor });
      setSistema((atual) => (atual ? { ...atual, [campo]: novoValor } : atual));
      setValorAjuste('');
      onRecarregar?.();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  if (!sistema || !maximos) {
    return (
      <header className="cabecalho-ficha">
        {erro ? <p role="alert">{erro}</p> : 'Carregando...'}
      </header>
    );
  }

  // Nulo = no máximo (ficha_sistema).
  const atuais: Record<RecursoAjuste, number> = {
    hp: sistema.hp_atual ?? maximos.hp,
    estamina: sistema.estamina_atual ?? maximos.estamina,
    pm: sistema.pm_atual ?? maximos.pm,
  };

  return (
    <header className="cabecalho-ficha" role="banner">
      <div className="cabecalho-ficha__retrato">
        <ImagemFichaOuPadrao personagemId={personagemId} papel="retrato" tamanho="grande" />
      </div>

      <div className="cabecalho-ficha__identidade">
        <div className="cabecalho-ficha__nome-linha">
          <h1 className="cabecalho-ficha__nome">{nome}</h1>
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
          <SeloFaccao faccao={sistema.faccao} />
        </div>
        <div className="cabecalho-ficha__detalhes">
          <span className="cabecalho-ficha__classe">
            {sistema.classe_tipo === 'fisico' ? '⚔ Físico' : '✨ Mágico'}
          </span>
          <span className="cabecalho-ficha__nivel">
            Nível {sistema.nivel}
            <EstrelasReset resets={sistema.resets} />
          </span>
        </div>
      </div>

      <div className="cabecalho-ficha__recursos">
        {RECURSOS.map((recurso) => {
          const atual = atuais[recurso];
          const maximo = maximos[recurso];
          const pct = maximo > 0 ? Math.min(100, Math.max(0, (atual / maximo) * 100)) : 0;
          return (
            <div key={recurso} className="recurso-barra">
              <div className="recurso-barra__rotulo">
                <span className="recurso-barra__nome">
                  <IconePixel nome={NOME_ICONE[recurso]} familia={FAMILIA_RECURSO[recurso]} tamanho={16} />
                  {ROTULO_RECURSO[recurso]}
                </span>
                <span className="recurso-barra__valores">
                  {formatarInteiro(atual)} / {formatarInteiro(maximo)}
                </span>
              </div>
              <div
                className="recurso-barra__progresso"
                role="progressbar"
                aria-valuenow={atual}
                aria-valuemin={Math.min(0, atual)}
                aria-valuemax={maximo}
                aria-label={`${ROTULO_RECURSO[recurso]} atual`}
              >
                <div
                  className={`recurso-barra__preenchimento recurso-barra__preenchimento--${recurso}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {podeEditar && (
        <section className="cabecalho-ficha__ajuste-rapido" aria-label="Ajuste rápido de recursos">
          <h2 className="visually-hidden">Ajuste rápido</h2>
          <div className="ajuste-rapido__seletor" role="group" aria-label="Escolher recurso">
            {RECURSOS.map((recurso) => (
              <button
                key={recurso}
                type="button"
                className={`ajuste-rapido__opcao ${recursoAjuste === recurso ? 'ajuste-rapido__opcao--ativa' : ''}`}
                onClick={() => setRecursoAjuste(recurso)}
                aria-pressed={recursoAjuste === recurso}
              >
                <IconePixel nome={NOME_ICONE[recurso]} familia={FAMILIA_RECURSO[recurso]} tamanho={16} />
                {ROTULO_RECURSO[recurso]}
              </button>
            ))}
          </div>

          <form className="ajuste-rapido__form" onSubmit={(e) => { e.preventDefault(); void handleAjusteRapido('mais'); }}>
            <label htmlFor="valor-ajuste" className="visually-hidden">Valor do ajuste</label>
            <input
              id="valor-ajuste"
              type="number"
              inputMode="numeric"
              min="1"
              value={valorAjuste}
              onChange={(e) => setValorAjuste(e.target.value)}
              placeholder="Valor"
              aria-label="Valor a adicionar ou subtrair"
            />
            <div className="ajuste-rapido__botoes">
              <button
                type="button"
                className="botao botao--perigo ajuste-rapido__botao"
                onClick={() => void handleAjusteRapido('menos')}
                disabled={salvando || !valorAjuste}
                aria-label={`Subtrair ${valorAjuste} de ${ROTULO_RECURSO[recursoAjuste]}`}
              >
                −
              </button>
              <button
                type="submit"
                className="botao botao--primario ajuste-rapido__botao"
                disabled={salvando || !valorAjuste}
                aria-label={`Adicionar ${valorAjuste} a ${ROTULO_RECURSO[recursoAjuste]}`}
              >
                +
              </button>
            </div>
          </form>
          {erro && <p className="ajuste-rapido__erro" role="alert">{erro}</p>}
        </section>
      )}
    </header>
  );
}