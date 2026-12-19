import { useState, useEffect } from 'react';
import { buscarFichaSistema, salvarFichaSistema, type FichaSistema, formatarInteiro } from './calculo';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { EstrelasReset } from './EstrelasReset';
import './CabecalhoFicha.css';

type Props = {
  personagemId: string;
  nome: string;
  tipoPersonagem: 'PC' | 'NPC';
  papel: 'jogador' | 'mestre';
  onRecarregar?: () => void;
  /** Sobe quando a ficha muda em outro lugar (painel salvo, versão restaurada). */
  recarga?: number;
};

type RascunhoRecursos = {
  hpAtual: string;
  estaminaAtual: string;
  pmAtual: string;
};

function obterRecurso(recursos: RascunhoRecursos, tipo: 'hp' | 'estamina' | 'pm'): string {
  switch (tipo) {
    case 'hp': return recursos.hpAtual;
    case 'estamina': return recursos.estaminaAtual;
    case 'pm': return recursos.pmAtual;
  }
}

function definirRecurso(recursos: RascunhoRecursos, tipo: 'hp' | 'estamina' | 'pm', valor: string): RascunhoRecursos {
  switch (tipo) {
    case 'hp': return { ...recursos, hpAtual: valor };
    case 'estamina': return { ...recursos, estaminaAtual: valor };
    case 'pm': return { ...recursos, pmAtual: valor };
  }
}

function maximoPara(tipo: 'hp' | 'estamina' | 'pm', hpMaximo: number, estaminaMaxima: number, pmMaximo: number): number {
  switch (tipo) {
    case 'hp': return hpMaximo;
    case 'estamina': return estaminaMaxima;
    case 'pm': return pmMaximo;
  }
}

function minimoPara(tipo: 'hp' | 'estamina' | 'pm'): number {
  switch (tipo) {
    case 'hp': return 0;
    case 'estamina': return -999;
    case 'pm': return 0;
  }
}

export function CabecalhoFicha({
  personagemId,
  nome,
  tipoPersonagem,
  papel,
  onRecarregar,
  recarga,
}: Props) {
  const [sistema, setSistema] = useState<FichaSistema | null>(null);
  const [recursos, setRecursos] = useState<RascunhoRecursos>({ hpAtual: '', estaminaAtual: '', pmAtual: '' });
  const [recursoAjuste, setRecursoAjuste] = useState<'hp' | 'estamina' | 'pm'>('hp');
  const [valorAjuste, setValorAjuste] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Carregar ficha do sistema
  useEffect(() => {
    let ativo = true;
    buscarFichaSistema(personagemId).then((data) => {
      if (ativo) setSistema(data);
    });
    return () => { ativo = false; };
  }, [personagemId, recarga]);

  // Inicializar recursos atuais quando sistema carrega
  useEffect(() => {
    if (sistema) {
      setRecursos({
        hpAtual: sistema.hp_atual === null ? '' : String(sistema.hp_atual),
        estaminaAtual: sistema.estamina_atual === null ? '' : String(sistema.estamina_atual),
        pmAtual: sistema.pm_atual === null ? '' : String(sistema.pm_atual),
      });
    }
  }, [sistema]);

  const podeEditar = papel === 'mestre' || (papel === 'jogador' && tipoPersonagem === 'PC');

  // Calcular máximos para exibição
  const hpMaximo = sistema?.hp_base ??
    (sistema?.nivel ? sistema.nivel * 5 + sistema.hp_base : 0);
  const estaminaMaxima = sistema?.estamina_base ??
    (sistema?.nivel ? sistema.nivel * 3 + sistema.estamina_base : 0);
  const pmMaximo = sistema?.pm_atual ?? 0;

  function inteiroOuNulo(texto: string): number | null {
    const t = texto.trim();
    if (t === '') return null;
    return Number.parseInt(t, 10);
  }

  async function handleAjusteRapido(tipo: 'menos' | 'mais') {
    const valor = inteiroOuNulo(valorAjuste);
    if (valor === null || valor === 0) return;

    const campoMap = { hp: 'hp_atual', estamina: 'estamina_atual', pm: 'pm_atual' };

    const campo = campoMap[recursoAjuste];
    const maximo = maximoPara(recursoAjuste, hpMaximo, estaminaMaxima, pmMaximo);
    const minimo = minimoPara(recursoAjuste);
    const atual = inteiroOuNulo(obterRecurso(recursos, recursoAjuste)) ?? maximo ?? 0;

    let novoValor: number;
    if (tipo === 'menos') {
      novoValor = Math.max(minimo, atual - valor);
    } else {
      novoValor = Math.min(maximo, atual + valor);
    }

    setErro(null);
    setSalvando(true);
    try {
      await salvarFichaSistema(personagemId, { [campo]: novoValor });
      setRecursos(definirRecurso(recursos, recursoAjuste, String(novoValor)));
      setValorAjuste('');
      onRecarregar?.();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  if (!sistema) {
    return <header className="cabecalho-ficha">Carregando...</header>;
  }

  const hpAtual = inteiroOuNulo(recursos.hpAtual) ?? sistema.hp_base;
  const estaminaAtual = inteiroOuNulo(recursos.estaminaAtual) ?? sistema.estamina_base;
  const pmAtual = inteiroOuNulo(recursos.pmAtual) ?? 0;

  const hpMax = sistema.hp_base + (sistema.nivel * 5);
  const estMax = sistema.estamina_base + (sistema.nivel * 3);
  const pmMax = sistema.pm_atual ?? 0;

  return (
    <header className="cabecalho-ficha" role="banner">
      <div className="cabecalho-ficha__retrato">
        <ImagemFichaOuPadrao personagemId={personagemId} papel="retrato" tamanho="grande" />
      </div>

      <div className="cabecalho-ficha__identidade">
        <div className="cabecalho-ficha__nome-linha">
          <h1 className="cabecalho-ficha__nome">{nome}</h1>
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
        <div className="recurso-barra">
          <div className="recurso-barra__rotulo">
            <span>❤ Vida</span>
            <span className="recurso-barra__valores">
              {formatarInteiro(hpAtual)} / {formatarInteiro(hpMax)}
            </span>
          </div>
          <div
            className="recurso-barra__progresso"
            role="progressbar"
            aria-valuenow={hpAtual}
            aria-valuemin={0}
            aria-valuemax={hpMax}
            aria-label="Vida atual"
          >
            <div
              className="recurso-barra__preenchimento recurso-barra__preenchimento--hp"
              style={{ width: hpMax > 0 ? `${Math.min(100, (hpAtual / hpMax) * 100)}%` : '0%' }}
            />
          </div>
        </div>

        <div className="recurso-barra">
          <div className="recurso-barra__rotulo">
            <span>⚡ Estamina</span>
            <span className="recurso-barra__valores">
              {formatarInteiro(estaminaAtual)} / {formatarInteiro(estMax)}
            </span>
          </div>
          <div
            className="recurso-barra__progresso"
            role="progressbar"
            aria-valuenow={estaminaAtual}
            aria-valuemin={-999}
            aria-valuemax={estMax}
            aria-label="Estamina atual"
          >
            <div
              className="recurso-barra__preenchimento recurso-barra__preenchimento--estamina"
              style={{ width: estMax > 0 ? `${Math.min(100, Math.max(0, (estaminaAtual / estMax) * 100))}%` : '0%' }}
            />
          </div>
        </div>

        <div className="recurso-barra">
          <div className="recurso-barra__rotulo">
            <span>🔮 PM</span>
            <span className="recurso-barra__valores">
              {formatarInteiro(pmAtual)} / {formatarInteiro(pmMax)}
            </span>
          </div>
          <div
            className="recurso-barra__progresso"
            role="progressbar"
            aria-valuenow={pmAtual}
            aria-valuemin={0}
            aria-valuemax={pmMax}
            aria-label="PM atual"
          >
            <div
              className="recurso-barra__preenchimento recurso-barra__preenchimento--pm"
              style={{ width: pmMax > 0 ? `${Math.min(100, (pmAtual / pmMax) * 100)}%` : '0%' }}
            />
          </div>
        </div>
      </div>

      {podeEditar && (
        <section className="cabecalho-ficha__ajuste-rapido" aria-label="Ajuste rápido de recursos">
          <h2 className="visually-hidden">Ajuste rápido</h2>
          <div className="ajuste-rapido__seletor" role="group" aria-label="Escolher recurso">
            <button
              type="button"
              className={`ajuste-rapido__opcao ${recursoAjuste === 'hp' ? 'ajuste-rapido__opcao--ativa' : ''}`}
              onClick={() => setRecursoAjuste('hp')}
              aria-pressed={recursoAjuste === 'hp'}
            >
              ❤ Vida
            </button>
            <button
              type="button"
              className={`ajuste-rapido__opcao ${recursoAjuste === 'estamina' ? 'ajuste-rapido__opcao--ativa' : ''}`}
              onClick={() => setRecursoAjuste('estamina')}
              aria-pressed={recursoAjuste === 'estamina'}
            >
              ⚡ Estamina
            </button>
            <button
              type="button"
              className={`ajuste-rapido__opcao ${recursoAjuste === 'pm' ? 'ajuste-rapido__opcao--ativa' : ''}`}
              onClick={() => setRecursoAjuste('pm')}
              aria-pressed={recursoAjuste === 'pm'}
            >
              🔮 PM
            </button>
          </div>

          <form className="ajuste-rapido__form" onSubmit={(e) => { e.preventDefault(); handleAjusteRapido('mais'); }}>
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
                onClick={() => handleAjusteRapido('menos')}
                disabled={salvando || !valorAjuste}
                aria-label={`Subtrair ${valorAjuste} de ${recursoAjuste}`}
              >
                −
              </button>
              <button
                type="submit"
                className="botao botao--primario ajuste-rapido__botao"
                disabled={salvando || !valorAjuste}
                aria-label={`Adicionar ${valorAjuste} a ${recursoAjuste}`}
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