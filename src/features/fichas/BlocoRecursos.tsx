import { useState } from 'react';
import { salvarFichaSistema, type CamposRecursos, type FichaSistema, type VisaoCalculo } from './calculo';
import { EstrelasReset } from './EstrelasReset';
import { formatarInteiro } from './calculo';
import { LIMITE_RACA, normalizarRaca } from './raca';
import { RegistrarReset } from './RegistrarReset';
import { BASES_FICHA_NOVA, BONUS_SORTE_MAX, NIVEIS_RESET, PISO_PM_FISICO } from './regras/tabelas';
import type { ClasseTipo } from './regras/tipos';
import './RecursosBonus.css';

type Props = {
  personagemId: string;
  sistema: FichaSistema;
  visao: VisaoCalculo;
  onSalvo: (campos: Partial<CamposRecursos>) => void;
  readOnly?: boolean;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
};

type Rascunho = {
  nivel: string;
  resets: string;
  classeTipo: string;
  hpBase: string;
  estaminaBase: string;
  pmBase: string;
  hpAtual: string;
  estaminaAtual: string;
  pmAtual: string;
  bonusSorte: string;
  pontosReservados: string;
  faccao: string;
  raca: string;
};

function inteiroOuNulo(texto: string): number | null {
  const t = texto.trim();
  if (t === '') return null;
  return Number.parseInt(t, 10);
}

function paraRascunho(s: FichaSistema): Rascunho {
  return {
    nivel: String(s.nivel),
    resets: String(s.resets),
    classeTipo: s.classe_tipo,
    hpBase: String(s.hp_base),
    estaminaBase: String(s.estamina_base),
    pmBase: String(s.pm_base),
    hpAtual: s.hp_atual === null ? '' : String(s.hp_atual),
    estaminaAtual: s.estamina_atual === null ? '' : String(s.estamina_atual),
    pmAtual: s.pm_atual === null ? '' : String(s.pm_atual),
    bonusSorte: String(s.bonus_sorte),
    pontosReservados: String(s.pontos_fisicos_reservados),
    faccao: s.faccao ?? '',
    raca: s.raca ?? '',
  };
}

const CAMPOS_BASE = ['hpBase', 'estaminaBase', 'pmBase'] as const;
const CAMPOS_INTEIROS = ['nivel', 'resets', 'hpBase', 'estaminaBase', 'pmBase', 'bonusSorte', 'pontosReservados'] as const;

// Ao trocar a classe, a base que ainda está no valor de ficha nova passa para o
// da outra classe; a que alguém já mudou fica como está (spec 5.11).
function trocarClasse(r: Rascunho, nova: ClasseTipo): Rascunho {
  const antes = BASES_FICHA_NOVA[r.classeTipo as ClasseTipo];
  const depois = BASES_FICHA_NOVA[nova];
  return {
    ...r,
    classeTipo: nova,
    hpBase: r.hpBase.trim() === String(antes.hp) ? String(depois.hp) : r.hpBase,
    estaminaBase: r.estaminaBase.trim() === String(antes.estamina) ? String(depois.estamina) : r.estaminaBase,
  };
}

export function BlocoRecursos({ personagemId, sistema, visao, onSalvo, readOnly = false, mostrarTitulo = true }: Props) {
  const [rascunho, setRascunho] = useState<Rascunho>(() => paraRascunho(sistema));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  // Reinicia o rascunho quando a ficha é recarregada (versão restaurada etc.).
  const [sistemaCarregado, setSistemaCarregado] = useState(sistema);
  if (sistema !== sistemaCarregado) {
    setSistemaCarregado(sistema);
    setRascunho(paraRascunho(sistema));
  }

  function atualizar(campo: keyof Rascunho, valor: string) {
    if (readOnly) return;
    setSalvo(false);
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  async function handleSalvar() {
    if (readOnly) return;
    const invalidos = CAMPOS_INTEIROS.filter((c) => !/^-?\d+$/.test(rascunho[c].trim()));
    if (invalidos.length > 0) {
      setErro('Campos numéricos inválidos. Use números inteiros.');
      return;
    }
    const pmAtual = inteiroOuNulo(rascunho.pmAtual);
    if (pmAtual !== null && pmAtual < 0) {
      setErro('O PM atual não pode ser negativo.');
      return;
    }
    const nivel = Number.parseInt(rascunho.nivel, 10);
    const resets = Number.parseInt(rascunho.resets, 10);
    const bonusSorte = Number.parseInt(rascunho.bonusSorte, 10);
    if (nivel < 1) return setErro('O nível começa em 1.');
    if (CAMPOS_BASE.some((c) => Number.parseInt(rascunho[c], 10) < 0)) return setErro('As bases não podem ser negativas.');
    if (resets < 0 || resets > NIVEIS_RESET.length) return setErro(`Resets vão de 0 a ${NIVEIS_RESET.length}.`);
    if (bonusSorte < 0 || bonusSorte > BONUS_SORTE_MAX) return setErro(`Bônus de Sorte vai de 0 a ${BONUS_SORTE_MAX}.`);

    // A facção (UI.8) e a raça (F17.4) são salvas com os recursos: quem edita
    // um edita os outros.
    const campos: Partial<CamposRecursos> & Pick<FichaSistema, 'faccao' | 'raca'> = {
      nivel,
      resets,
      classe_tipo: rascunho.classeTipo as FichaSistema['classe_tipo'],
      hp_base: Number.parseInt(rascunho.hpBase, 10),
      estamina_base: Number.parseInt(rascunho.estaminaBase, 10),
      pm_base: Number.parseInt(rascunho.pmBase, 10),
      hp_atual: inteiroOuNulo(rascunho.hpAtual),
      estamina_atual: inteiroOuNulo(rascunho.estaminaAtual),
      pm_atual: pmAtual,
      bonus_sorte: bonusSorte,
      pontos_fisicos_reservados: Number.parseInt(rascunho.pontosReservados, 10),
      faccao: rascunho.faccao === 'solar' || rascunho.faccao === 'lunar' ? rascunho.faccao : null,
      raca: normalizarRaca(rascunho.raca),
    };
    setErro(null);
    setSalvando(true);
    try {
      await salvarFichaSistema(personagemId, campos);
      onSalvo(campos);
      setSalvo(true);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  const { recursos } = visao;
  const pm = visao.linhas.find((l) => l.campo === 'pm');
  const salvos = paraRascunho(sistema);
  const semSalvar = (Object.keys(salvos) as (keyof Rascunho)[]).some((c) => rascunho[c] !== salvos[c]);

  return (
    <section className="bloco-recursos">
      {mostrarTitulo && <h2>Recursos</h2>}
      {erro && <p role="alert">{erro}</p>}
      {salvo && <p role="status">Recursos salvos.</p>}

      <div className="recursos-grade">
        <label className="campo recurso-campo">
          <span>Nível</span>
          <input type="text" inputMode="numeric" value={rascunho.nivel}
            onChange={(e) => atualizar('nivel', e.target.value)} disabled={readOnly} />
        </label>
        <div className="campo recurso-campo">
          <span className="recurso-campo__resets">
            Resets
            <EstrelasReset resets={Number.parseInt(rascunho.resets, 10) || 0} />
          </span>
          <input type="text" inputMode="numeric" aria-label="Resets" value={rascunho.resets}
            onChange={(e) => atualizar('resets', e.target.value)} disabled={readOnly} />
        </div>
        <label className="campo recurso-campo">
          <span>Classe</span>
          <select value={rascunho.classeTipo}
            onChange={(e) => {
              setSalvo(false);
              const nova = e.target.value as ClasseTipo;
              setRascunho((atual) => trocarClasse(atual, nova));
            }} disabled={readOnly}>
            <option value="fisico">Físico</option>
            <option value="magico">Mágico</option>
          </select>
        </label>
        <label className="campo recurso-campo">
          <span>Ascensão</span>
          <select value={rascunho.faccao}
            onChange={(e) => atualizar('faccao', e.target.value)} disabled={readOnly}>
            <option value="">Sem ascensão</option>
            <option value="solar">Solar</option>
            <option value="lunar">Lunar</option>
          </select>
        </label>
        <label className="campo recurso-campo">
          <span>Raça</span>
          <input type="text" maxLength={LIMITE_RACA} value={rascunho.raca}
            onChange={(e) => atualizar('raca', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>HP base</span>
          <input type="text" inputMode="numeric" value={rascunho.hpBase}
            onChange={(e) => atualizar('hpBase', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>Estamina base</span>
          <input type="text" inputMode="numeric" value={rascunho.estaminaBase}
            onChange={(e) => atualizar('estaminaBase', e.target.value)} disabled={readOnly} />
        </label>
        {rascunho.classeTipo === 'magico' && (
          <label className="campo recurso-campo">
            <span>Base de PM</span>
            <input type="text" inputMode="numeric" value={rascunho.pmBase}
              onChange={(e) => atualizar('pmBase', e.target.value)} disabled={readOnly} />
          </label>
        )}
        <label className="campo recurso-campo">
          <span>HP atual (vazio = máx.)</span>
          <input type="text" inputMode="numeric" value={rascunho.hpAtual}
            onChange={(e) => atualizar('hpAtual', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>Estamina atual (vazio = máx.)</span>
          <input type="text" inputMode="numeric" value={rascunho.estaminaAtual}
            onChange={(e) => atualizar('estaminaAtual', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>PM atual (vazio = máx.)</span>
          <input type="text" inputMode="numeric" value={rascunho.pmAtual}
            onChange={(e) => atualizar('pmAtual', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>{`Bônus de Sorte (0–${BONUS_SORTE_MAX})`}</span>
          <input type="text" inputMode="numeric" value={rascunho.bonusSorte}
            onChange={(e) => atualizar('bonusSorte', e.target.value)} disabled={readOnly} />
        </label>
        <label className="campo recurso-campo">
          <span>Pontos físicos reservados</span>
          <input type="text" inputMode="numeric" value={rascunho.pontosReservados}
            onChange={(e) => atualizar('pontosReservados', e.target.value)} disabled={readOnly} />
        </label>
      </div>

      <dl className="recursos-maximos">
        <div>
          <dt>HP máximo</dt>
          <dd>{formatarInteiro(visao.linhas.find((l) => l.campo === 'hp')?.total ?? null)}
            <small>
              base {formatarInteiro(recursos.hp.base)} + nível {formatarInteiro(recursos.hp.porNivel)}
              {' + '}CON {formatarInteiro(recursos.hp.porConstituicao)}
              {' + '}reset {formatarInteiro(recursos.hp.porReset)}
            </small>
          </dd>
        </div>
        <div>
          <dt>Estamina máxima</dt>
          <dd>{formatarInteiro(visao.linhas.find((l) => l.campo === 'estamina')?.total ?? null)}
            <small>
              base {formatarInteiro(recursos.estamina.base)} + CON {formatarInteiro(recursos.estamina.porConstituicao)}
              {' + '}reset {formatarInteiro(recursos.estamina.porReset)}
            </small>
          </dd>
        </div>
        <div>
          <dt>PM máximo</dt>
          <dd>{formatarInteiro(pm?.total ?? null)}
            <small>
              {recursos.pm.noPiso
                ? `mínimo da classe Física: ${formatarInteiro(PISO_PM_FISICO)}`
                : `${recursos.pm.base > 0 ? `base ${formatarInteiro(recursos.pm.base)} + ` : ''}atributos ${formatarInteiro(recursos.pm.atributos)}`}
              {recursos.pm.porNivelMagico > 0 && ` + nível ${formatarInteiro(recursos.pm.porNivelMagico)}`}
              {pm?.cortadoEm != null && `, no teto de ${formatarInteiro(pm.cortadoEm)}`}
            </small>
          </dd>
        </div>
      </dl>

      {!readOnly && (
        <div className="recursos-acoes">
          <button type="button" className="botao--primario" disabled={salvando} onClick={handleSalvar}>
            {salvando ? 'Salvando...' : 'Salvar recursos'}
          </button>
          <RegistrarReset personagemId={personagemId} sistema={sistema} semSalvar={semSalvar} onRegistrado={onSalvo} />
        </div>
      )}
    </section>
  );
}
