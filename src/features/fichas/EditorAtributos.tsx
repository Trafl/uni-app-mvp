import { useState } from 'react';
import { salvarAtributos, type AtributoFicha, type CodigoAtributo } from './atributos';
import { DADOS } from './regras/tabelas';
import type { Passivos } from './regras/passivos';
import type { AtributoComEfeitos } from './regras/efeitos';
import { RadarAtributos } from './RadarAtributos';
import './Atributos.css';

type Props = {
  personagemId: string;
  atributos: readonly AtributoFicha[];
  passivos: Passivos;
  // Efeitos de equipamento por atributo (F15.2); o campo Valor segue sendo a base.
  comEquipamento?: readonly AtributoComEfeitos[];
  onSalvo: (atributos: AtributoFicha[]) => void;
  readOnly?: boolean;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
};

type RascunhoAtributo = {
  codigo: CodigoAtributo;
  valorTexto: string;
  dado: string;
  principal: boolean;
  sacrificioTexto: string;
};

function paraRascunho(atributos: readonly AtributoFicha[]): RascunhoAtributo[] {
  return atributos.map((a) => ({
    codigo: a.codigo,
    valorTexto: String(a.valor),
    dado: a.dado,
    principal: a.principal,
    sacrificioTexto: String(a.sacrificioPercentual),
  }));
}

function formatarMultiplicador(centesimos: number | null): string {
  if (centesimos === null) return '—';
  return `×${(centesimos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
}

export function EditorAtributos({
  personagemId,
  atributos,
  passivos,
  comEquipamento,
  onSalvo,
  readOnly = false,
  mostrarTitulo = true,
}: Props) {
  const [rascunho, setRascunho] = useState<RascunhoAtributo[]>(() => paraRascunho(atributos));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  // Reinicia o rascunho quando os atributos são recarregados (versão, outra aba).
  const [atributosCarregados, setAtributosCarregados] = useState(atributos);
  if (atributos !== atributosCarregados) {
    setAtributosCarregados(atributos);
    setRascunho(paraRascunho(atributos));
  }

  const calculados = new Map(passivos.porAtributo.map((p) => [p.codigo, p]));

  function atualizar(codigo: CodigoAtributo, mudanca: Partial<RascunhoAtributo>) {
    if (readOnly) return;
    setSalvo(false);
    setRascunho((atual) =>
      atual.map((a) => (a.codigo === codigo ? { ...a, ...mudanca } : a)),
    );
  }

  async function handleSalvar() {
    if (readOnly) return;
    const invalidos = rascunho.filter((a) => !/^-?\d+$/.test(a.valorTexto.trim()));
    if (invalidos.length > 0) {
      setErro(`Valor inválido em: ${invalidos.map((a) => a.codigo).join(', ')}. Use números inteiros.`);
      return;
    }
    const sacrifícios = rascunho.map((a) => Number.parseFloat(a.sacrificioTexto.trim().replace(',', '.')));
    if (sacrifícios.some((s) => !Number.isFinite(s) || s < 0)) {
      setErro('Sacrifício inválido. Use números maiores ou iguais a zero.');
      return;
    }
    const novos: AtributoFicha[] = rascunho.map((a, i) => ({
      codigo: a.codigo,
      valor: Number.parseInt(a.valorTexto.trim(), 10),
      dado: a.dado,
      principal: a.principal,
      sacrificioPercentual: sacrifícios[i],
    }));
    setErro(null);
    setSalvando(true);
    try {
      await salvarAtributos(personagemId, novos);
      onSalvo(novos);
      setSalvo(true);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="editor-atributos">
      {mostrarTitulo && <h2>Atributos</h2>}
      {erro && <p role="alert">{erro}</p>}
      {salvo && <p role="status">Atributos salvos.</p>}
      <div className="editor-atributos__corpo">
      <RadarAtributos
        pontos={rascunho.map((a) => ({
          codigo: a.codigo,
          valor: /^-?\d+$/.test(a.valorTexto.trim()) ? Number.parseInt(a.valorTexto.trim(), 10) : 0,
          principal: a.principal,
        }))}
      />
      <div className="atributos-grade">
        {rascunho.map((atributo) => {
          const calc = calculados.get(atributo.codigo);
          return (
            <div key={atributo.codigo} className={`atributo-card${atributo.principal ? ' atributo-card--principal' : ''}`}>
              <span className="atributo-card__topo">
                <span className="atributo-card__codigo">{atributo.codigo}</span>
                {atributo.principal && <span className="atributo-card__estrela" aria-hidden="true">✦</span>}
              </span>
              <label className="atributo-card__campo atributo-card__campo--valor">
                <span>Valor</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={atributo.valorTexto}
                  onChange={(evento) => atualizar(atributo.codigo, { valorTexto: evento.target.value })}
                  disabled={readOnly}
                />
              </label>
              <label className="atributo-card__campo">
                <span>Dado</span>
                <select
                  value={atributo.dado}
                  onChange={(evento) => atualizar(atributo.codigo, { dado: evento.target.value })}
                  disabled={readOnly}
                >
                  <option value="">—</option>
                  {DADOS.map((dado) => (
                    <option key={dado} value={dado}>
                      {dado}
                    </option>
                  ))}
                </select>
              </label>
              <label className="atributo-card__campo">
                <span>Sacrifício %</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={atributo.sacrificioTexto}
                  onChange={(evento) => atualizar(atributo.codigo, { sacrificioTexto: evento.target.value })}
                  disabled={readOnly}
                />
              </label>
              <label className="atributo-card__principal">
                <input
                  type="checkbox"
                  checked={atributo.principal}
                  onChange={(evento) => atualizar(atributo.codigo, { principal: evento.target.checked })}
                  disabled={readOnly}
                />
                Principal
              </label>
              {(() => {
                const equip = comEquipamento?.find((e) => e.codigo === atributo.codigo);
                if (!equip || equip.efeitos === 0) return null;
                return (
                  <p className="atributo-card__equipamento">
                    Equipado: <strong>{equip.total.toLocaleString('pt-BR')}</strong>{' '}
                    <span>
                      ({equip.parcelas.map((p) => `${p.quantia < 0 ? '' : '+'}${p.quantia.toLocaleString('pt-BR')} ${p.origem}`).join(', ')})
                    </span>
                  </p>
                );
              })()}
              <div className="atributo-card__calc">
                <span>Multiplicador {formatarMultiplicador(calc?.multiplicador ?? null)}</span>
                <span>
                  Bônus efetivo{' '}
                  {calc?.bonusEfetivo == null
                    ? '—'
                    : calc.bonusEfetivoComMaestria
                      ? `+${calc.bonusEfetivo}`
                      : `${calc.bonusEfetivo} (sem maestria)`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      </div>
      {!readOnly && (
        <button type="button" className="botao--primario" disabled={salvando} onClick={handleSalvar}>
          {salvando ? 'Salvando...' : 'Salvar atributos'}
        </button>
      )}
    </section>
  );
}
