import { useState } from 'react';
import {
  apagarBonus,
  atualizarBonus,
  criarBonus,
  ROTULOS_BONUS,
  type BonusFicha,
} from './calculo';
import { CAMPOS_BONUS, type CampoBonus } from './regras/bonus';
import './RecursosBonus.css';

type Props = {
  personagemId: string;
  bonus: readonly BonusFicha[];
  onMudou: () => void;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
  readOnly?: boolean;
};

function LinhaBonus({ item, onMudou, readOnly }: { item: BonusFicha; onMudou: () => void; readOnly?: boolean }) {
  const [valor, setValor] = useState(String(item.valor));
  const [nota, setNota] = useState(item.nota);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (readOnly) return;
    const numero = Number.parseFloat(valor.trim().replace(',', '.'));
    if (!Number.isFinite(numero)) {
      setErro('Valor inválido.');
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await atualizarBonus(item.id, { valor: numero, nota: nota.trim() });
      onMudou();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  async function remover() {
    if (readOnly) return;
    setSalvando(true);
    try {
      await apagarBonus(item.id);
      onMudou();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <li className="bonus-item">
      <span className="bonus-item__campo">{ROTULOS_BONUS[item.campo as CampoBonus] ?? item.campo}</span>
      <input
        className="bonus-item__valor"
        type="text"
        inputMode="decimal"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        aria-label="Valor do bônus"
        disabled={readOnly}
      />
      <input
        className="bonus-item__nota"
        type="text"
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        placeholder="Nota (origem)"
        aria-label="Nota do bônus"
        disabled={readOnly}
      />
      {!readOnly && (
        <>
          <button type="button" disabled={salvando} onClick={salvar}>Salvar</button>
          <button type="button" disabled={salvando} onClick={remover}>Remover</button>
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
    </li>
  );
}

export function EditorBonus({ personagemId, bonus, onMudou, readOnly = false, mostrarTitulo = true }: Props) {
  const [campo, setCampo] = useState<CampoBonus>('estamina');
  const [valor, setValor] = useState('');
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function adicionar() {
    if (readOnly) return;
    const numero = Number.parseFloat(valor.trim().replace(',', '.'));
    if (!Number.isFinite(numero)) {
      setErro('Informe um valor numérico.');
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await criarBonus(personagemId, campo, numero, nota);
      setValor('');
      setNota('');
      onMudou();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="editor-bonus">
      {mostrarTitulo && <h3>Bônus manuais</h3>}
      {erro && <p role="alert">{erro}</p>}
      {bonus.length === 0 ? (
        <p className="texto-suave">Nenhum bônus cadastrado.</p>
      ) : (
        <ul className="bonus-lista">
          {bonus.map((item) => (
            <LinhaBonus key={item.id} item={item} onMudou={onMudou} readOnly={readOnly} />
          ))}
        </ul>
      )}
      {!readOnly && (
        <div className="bonus-novo">
          <label className="campo">
            <span>Campo</span>
            <select value={campo} onChange={(e) => setCampo(e.target.value as CampoBonus)} aria-label="Campo do bônus">
              {CAMPOS_BONUS.map((c) => (
                <option key={c} value={c}>{ROTULOS_BONUS[c]}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Valor</span>
            <input
              type="text"
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0"
              aria-label="Valor do novo bônus"
            />
          </label>
          <label className="campo bonus-novo__nota">
            <span>Nota (origem)</span>
            <input
              type="text"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="De onde vem o bônus"
              aria-label="Nota do novo bônus"
            />
          </label>
          <button type="button" className="botao--secundario" disabled={salvando} onClick={adicionar}>
            Adicionar
          </button>
        </div>
      )}
    </div>
  );
}
