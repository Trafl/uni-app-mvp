import { useState } from 'react';
import { salvarFichaSistema, type CamposRecursos, type FichaSistema, type VisaoCalculo } from './calculo';
import { EstrelasReset } from './EstrelasReset';
import { formatarInteiro } from './calculo';
import { LIMITE_RACA, normalizarRaca } from './raca';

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
    hpAtual: s.hp_atual === null ? '' : String(s.hp_atual),
    estaminaAtual: s.estamina_atual === null ? '' : String(s.estamina_atual),
    pmAtual: s.pm_atual === null ? '' : String(s.pm_atual),
    bonusSorte: String(s.bonus_sorte),
    pontosReservados: String(s.pontos_fisicos_reservados),
    faccao: s.faccao ?? '',
    raca: s.raca ?? '',
  };
}

const CAMPOS_INTEIROS = ['nivel', 'resets', 'hpBase', 'estaminaBase', 'bonusSorte', 'pontosReservados'] as const;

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
    if (resets < 0 || resets > 7) return setErro('Resets vão de 0 a 7.');
    if (bonusSorte < 0 || bonusSorte > 6) return setErro('Bônus de Sorte vai de 0 a 6.');

    // A facção (UI.8) e a raça (F17.4) são salvas com os recursos: quem edita
    // um edita os outros.
    const campos: Partial<CamposRecursos> & Pick<FichaSistema, 'faccao' | 'raca'> = {
      nivel,
      resets,
      classe_tipo: rascunho.classeTipo as FichaSistema['classe_tipo'],
      hp_base: Number.parseInt(rascunho.hpBase, 10),
      estamina_base: Number.parseInt(rascunho.estaminaBase, 10),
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

  return (
    <section className="bloco-recursos">
      {mostrarTitulo && <h2>Recursos</h2>}
      {erro && <p role="alert">{erro}</p>}
      {salvo && <p role="status">Recursos salvos.</p>}

      <div className="recursos-grade">
        <label className="recurso-campo">
          <span>Nível</span>
          <input type="text" inputMode="numeric" value={rascunho.nivel}
            onChange={(e) => atualizar('nivel', e.target.value)} disabled={readOnly} />
        </label>
        <div className="recurso-campo">
          <span>Resets</span>
          <EstrelasReset resets={Number.parseInt(rascunho.resets, 10) || 0} />
          <input type="text" inputMode="numeric" aria-label="Resets" value={rascunho.resets}
            onChange={(e) => atualizar('resets', e.target.value)} disabled={readOnly} />
        </div>
        <label className="recurso-campo">
          <span>Classe</span>
          <select value={rascunho.classeTipo}
            onChange={(e) => atualizar('classeTipo', e.target.value)} disabled={readOnly}>
            <option value="fisico">Físico</option>
            <option value="magico">Mágico</option>
          </select>
        </label>
        <label className="recurso-campo">
          <span>Facção</span>
          <select value={rascunho.faccao}
            onChange={(e) => atualizar('faccao', e.target.value)} disabled={readOnly}>
            <option value="">Sem facção</option>
            <option value="solar">Solar</option>
            <option value="lunar">Lunar</option>
          </select>
        </label>
        <label className="recurso-campo">
          <span>Raça</span>
          <input type="text" maxLength={LIMITE_RACA} value={rascunho.raca}
            onChange={(e) => atualizar('raca', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>HP base</span>
          <input type="text" inputMode="numeric" value={rascunho.hpBase}
            onChange={(e) => atualizar('hpBase', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Estamina base</span>
          <input type="text" inputMode="numeric" value={rascunho.estaminaBase}
            onChange={(e) => atualizar('estaminaBase', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>HP atual (vazio = máx.)</span>
          <input type="text" inputMode="numeric" value={rascunho.hpAtual}
            onChange={(e) => atualizar('hpAtual', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Estamina atual (vazio = máx.)</span>
          <input type="text" inputMode="numeric" value={rascunho.estaminaAtual}
            onChange={(e) => atualizar('estaminaAtual', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>PM atual (vazio = máx.)</span>
          <input type="text" inputMode="numeric" value={rascunho.pmAtual}
            onChange={(e) => atualizar('pmAtual', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
          <span>Bônus de Sorte (0–6)</span>
          <input type="text" inputMode="numeric" value={rascunho.bonusSorte}
            onChange={(e) => atualizar('bonusSorte', e.target.value)} disabled={readOnly} />
        </label>
        <label className="recurso-campo">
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
              base {formatarInteiro(recursos.estamina.base)} + nível {formatarInteiro(recursos.estamina.porNivel)}
              {' + '}reset {formatarInteiro(recursos.estamina.porReset)}
            </small>
          </dd>
        </div>
        <div>
          <dt>PM máximo</dt>
          <dd>{formatarInteiro(visao.linhas.find((l) => l.campo === 'pm')?.total ?? null)}
            <small>
              atributos {formatarInteiro(recursos.pm.atributos)}
              {recursos.pm.porNivelMagico > 0 && ` + nível ${formatarInteiro(recursos.pm.porNivelMagico)}`}
            </small>
          </dd>
        </div>
      </dl>

      {!readOnly && (
        <button type="button" className="botao--primario" disabled={salvando} onClick={handleSalvar}>
          {salvando ? 'Salvando...' : 'Salvar recursos'}
        </button>
      )}
    </section>
  );
}
