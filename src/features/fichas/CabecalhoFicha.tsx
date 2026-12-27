import { useState, useEffect } from 'react';
import {
  buscarBonus,
  buscarEfeitosAtivos,
  buscarFichaSistema,
  buscarMaestriasResumo,
  montarVisaoCalculo,
  salvarFichaSistema,
  type FichaSistema,
} from './calculo';
import { buscarAtributos } from './atributos';
import { useVersaoItens } from './versaoItens';
import { aplicarAjuste, CAMPO_RECURSO, type RecursoAjuste } from './ajusteRapido';
import { IconePixel } from '../../ui/IconePixel';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { EstrelasReset } from './EstrelasReset';
import { SeloFaccao } from './SeloFaccao';
import { PilulaRaca } from './PilulaRaca';
import { SeloMorto } from './SeloMorto';
import { AnelRecurso } from './AnelRecurso';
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
  /** PC arquivado: selo "Morto" e retrato sem cor (F17.1). */
  morto?: boolean;
  /** Sem ajuste rápido, para quem só lê a ficha. */
  somenteLeitura?: boolean;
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
  morto = false,
  somenteLeitura = false,
}: Props) {
  const [sistema, setSistema] = useState<FichaSistema | null>(null);
  const [maximos, setMaximos] = useState<Maximos | null>(null);
  const [recursoAjuste, setRecursoAjuste] = useState<RecursoAjuste>('hp');
  const [valorAjuste, setValorAjuste] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const versaoItens = useVersaoItens(personagemId);
  const [salvando, setSalvando] = useState(false);

  // Ficha e máximos (com bônus manuais) pelo cálculo já existente em regras/.
  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarFichaSistema(personagemId),
      buscarAtributos(personagemId),
      buscarBonus(personagemId),
      buscarMaestriasResumo(personagemId),
      buscarEfeitosAtivos(personagemId),
    ])
      .then(([dados, atributos, bonus, maestrias, efeitos]) => {
        if (!ativo || !dados) return;
        const visao = montarVisaoCalculo({ sistema: dados, atributos, bonus, maestrias, efeitos });
        const total = (campo: RecursoAjuste) => visao.linhas.find((l) => l.campo === campo)?.total ?? 0;
        setSistema(dados);
        setMaximos({ hp: total('hp'), estamina: total('estamina'), pm: total('pm') });
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => { ativo = false; };
  }, [personagemId, recarga, versaoItens]);

  const podeEditar = !somenteLeitura && (papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC'));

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
      <div className={`cabecalho-ficha__retrato${morto ? ' cabecalho-ficha__retrato--morto' : ''}`}>
        <ImagemFichaOuPadrao personagemId={personagemId} papel="retrato" tamanho="grande" />
        {morto && (
          <span className="cabecalho-ficha__caveira">
            <IconePixel nome="caveira" familia="osso" tamanho={48} />
          </span>
        )}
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
          {morto && <SeloMorto />}
          <span className="cabecalho-ficha__classe">
            {sistema.classe_tipo === 'fisico' ? 'Físico' : 'Mágico'}
          </span>
          <PilulaRaca raca={sistema.raca} />
          <span className="cabecalho-ficha__nivel">
            Nível {sistema.nivel}
            <EstrelasReset resets={sistema.resets} />
          </span>
        </div>
      </div>

      <div className="cabecalho-ficha__recursos">
        {RECURSOS.map((recurso) => (
          <AnelRecurso
            key={recurso}
            recurso={recurso}
            rotulo={ROTULO_RECURSO[recurso]}
            atual={atuais[recurso]}
            maximo={maximos[recurso]}
          />
        ))}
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