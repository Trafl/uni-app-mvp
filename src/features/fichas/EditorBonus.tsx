import { useState } from 'react';
import {
  apagarBonus,
  atualizarBonus,
  criarBonus,
  ROTULOS_BONUS,
  type BonusFicha,
} from './calculo';
import { CAMPOS_BONUS, type CampoBonus } from './regras/bonus';

type Props = {
  personagemId: string;
  bonus: readonly BonusFicha[];
  onMudou: () => void;
};

function LinhaBonus({ item, onMudou }: { item: BonusFicha; onMudou: () => void }) {
  const [valor, setValor] = useState(String(item.valor));
  const [nota, setNota] = useState(item.nota);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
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
      />
      <input
        className="bonus-item__nota"
        type="text"
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        placeholder="Nota (origem)"
        aria-label="Nota do bônus"
      />
      <button type="button" disabled={salvando} onClick={salvar}>Salvar</button>
      <button type="button" disabled={salvando} onClick={remover}>Remover</button>
      {erro && <p role="alert">{erro}</p>}
    </li>
  );
}

export function EditorBonus({ personagemId, bonus, onMudou }: Props) {
  const [campo, setCampo] = useState<CampoBonus>('estamina');
  const [valor, setValor] = useState('');
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function adicionar() {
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
      <h3>Bônus manuais</h3>
      {erro && <p role="alert">{erro}</p>}
      {bonus.length === 0 ? (
        <p className="texto-secundario">Nenhum bônus cadastrado.</p>
      ) : (
        <ul className="bonus-lista">
          {bonus.map((item) => (
            <LinhaBonus key={item.id} item={item} onMudou={onMudou} />
          ))}
        </ul>
      )}
      <div className="bonus-novo">
        <select value={campo} onChange={(e) => setCampo(e.target.value as CampoBonus)} aria-label="Campo do bônus">
          {CAMPOS_BONUS.map((c) => (
            <option key={c} value={c}>{ROTULOS_BONUS[c]}</option>
          ))}
        </select>
        <input
          type="text"
          inputMode="decimal"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="Valor"
          aria-label="Valor do novo bônus"
        />
        <input
          type="text"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Nota (origem)"
          aria-label="Nota do novo bônus"
        />
        <button type="button" className="botao--primario" disabled={salvando} onClick={adicionar}>
          Adicionar
        </button>
      </div>
    </div>
  );
}
