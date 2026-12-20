import { useId, useState, type FormEvent } from 'react';
import { CODIGOS_ATRIBUTO, type CodigoAtributo } from '../fichas/regras/tabelas';
import type { AlvoEfeito, TipoEfeito } from '../fichas/regras/efeitos';
import {
  apagarEfeito,
  criarEfeito,
  definirAtributoDano,
  descreverEfeito,
  OPCOES_ALVO,
  rotuloAlvo,
  type EfeitoItem,
} from './efeitosItem';

type Props = {
  itemId: string;
  nomeItem: string;
  atributoDano: string | null;
  efeitos: readonly EfeitoItem[];
  // Só o mestre edita (plano F15, 20/12/2026); os demais só leem.
  podeEditar: boolean;
  aoMudar: () => void;
};

// Efeitos de um equipamento (F15.2): leitura para todos e, para o mestre, o
// editor com adicionar e remover, além do atributo do dano da arma. Todo
// efeito entra em cima da base; os de dano só valem na ação com a arma.
export function EfeitosEquipamento({ itemId, nomeItem, atributoDano, efeitos, podeEditar, aoMudar }: Props) {
  const [editando, setEditando] = useState(false);
  const [alvo, setAlvo] = useState<AlvoEfeito>('FOR');
  const [tipo, setTipo] = useState<TipoEfeito>('fixo');
  const [valor, setValor] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const id = useId().replace(/:/g, '');

  const vazio = efeitos.length === 0 && !atributoDano;
  if (vazio && !podeEditar) return null;

  async function executar(acao: () => Promise<void>) {
    setErro(null);
    setSalvando(true);
    try {
      await acao();
      aoMudar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  function adicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const numero = Number.parseFloat(valor.trim().replace(',', '.'));
    if (!Number.isFinite(numero) || numero === 0) {
      setErro('Informe um valor diferente de zero.');
      return;
    }
    const ordem = efeitos.reduce((maior, e) => Math.max(maior, e.ordem), -1) + 1;
    void executar(async () => {
      await criarEfeito(itemId, { alvo, tipo, valor: numero }, ordem);
      setValor('');
    });
  }

  return (
    <div className="efeitos-equipamento" role="group" aria-label={`Efeitos de ${nomeItem}`}>
      {!vazio && (
        <ul className="efeitos-equipamento__lista">
          {atributoDano && (
            <li className="efeitos-equipamento__efeito efeitos-equipamento__efeito--dano">
              Dano com {atributoDano}
            </li>
          )}
          {efeitos.map((efeito) => (
            <li key={efeito.id} className="efeitos-equipamento__efeito">
              <span>{descreverEfeito(efeito)}</span>
              {podeEditar && editando && (
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  disabled={salvando}
                  aria-label={`Remover ${descreverEfeito(efeito)}`}
                  onClick={() => void executar(() => apagarEfeito(efeito.id))}
                >
                  Remover
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {podeEditar && (
        <button
          type="button"
          className="botao--secundario botao--pequeno efeitos-equipamento__alternar"
          aria-expanded={editando}
          aria-controls={`${id}-editor`}
          onClick={() => setEditando((v) => !v)}
        >
          {editando ? 'Fechar efeitos' : 'Editar efeitos'}
        </button>
      )}
      {podeEditar && editando && (
        <div id={`${id}-editor`} className="efeitos-equipamento__editor">
          <label className="campo">
            <span>Atributo do dano</span>
            <select
              value={atributoDano ?? ''}
              disabled={salvando}
              onChange={(evento) =>
                void executar(() =>
                  definirAtributoDano(itemId, (evento.target.value || null) as CodigoAtributo | null),
                )
              }
            >
              <option value="">Não definido</option>
              {CODIGOS_ATRIBUTO.map((codigo) => (
                <option key={codigo} value={codigo}>
                  {codigo}
                </option>
              ))}
            </select>
          </label>
          <form className="efeitos-equipamento__novo" onSubmit={adicionar}>
            <label className="campo">
              <span>Alvo</span>
              <select value={alvo} onChange={(evento) => setAlvo(evento.target.value as AlvoEfeito)}>
                {OPCOES_ALVO.map((grupo) => (
                  <optgroup key={grupo.grupo} label={grupo.grupo}>
                    {grupo.alvos.map((a) => (
                      <option key={a} value={a}>
                        {rotuloAlvo(a)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Tipo</span>
              <select value={tipo} onChange={(evento) => setTipo(evento.target.value as TipoEfeito)}>
                <option value="fixo">Fixo</option>
                <option value="percentual">% da base</option>
              </select>
            </label>
            <label className="campo">
              <span>Valor</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder={tipo === 'percentual' ? '10' : '300'}
                value={valor}
                onChange={(evento) => setValor(evento.target.value)}
              />
            </label>
            <button className="botao--primario" type="submit" disabled={salvando || valor.trim() === ''}>
              Adicionar efeito
            </button>
          </form>
          <p className="efeitos-equipamento__ajuda">
            Fixo soma o valor; % da base usa o valor sem equipamento. Reduções em pontos percentuais
            (2 = 2%). Efeitos de dano só valem na ação com a arma.
          </p>
        </div>
      )}
      {erro && <p role="alert">{erro}</p>}
    </div>
  );
}
