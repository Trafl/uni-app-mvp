import { useEffect, useState } from 'react';
import { buscarAtributos, salvarAtributos, type AtributoFicha, type CodigoAtributo } from './atributos';
import { DADOS } from './regras/tabelas';

type Props = {
  personagemId: string;
};

type RascunhoAtributo = {
  codigo: CodigoAtributo;
  valorTexto: string;
  dado: string;
  principal: boolean;
};

function paraRascunho(atributos: readonly AtributoFicha[]): RascunhoAtributo[] {
  return atributos.map((a) => ({
    codigo: a.codigo,
    valorTexto: String(a.valor),
    dado: a.dado,
    principal: a.principal,
  }));
}

export function EditorAtributos({ personagemId }: Props) {
  const [rascunho, setRascunho] = useState<RascunhoAtributo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  useEffect(() => {
    let ativo = true;
    buscarAtributos(personagemId)
      .then((lista) => {
        if (ativo) setRascunho(paraRascunho(lista));
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  function atualizar(codigo: CodigoAtributo, mudanca: Partial<RascunhoAtributo>) {
    setSalvo(false);
    setRascunho((atual) =>
      atual?.map((a) => (a.codigo === codigo ? { ...a, ...mudanca } : a)) ?? atual,
    );
  }

  async function handleSalvar() {
    if (!rascunho) return;
    const invalidos = rascunho.filter((a) => !/^-?\d+$/.test(a.valorTexto.trim()));
    if (invalidos.length > 0) {
      setErro(`Valor inválido em: ${invalidos.map((a) => a.codigo).join(', ')}. Use números inteiros.`);
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await salvarAtributos(
        personagemId,
        rascunho.map((a) => ({
          codigo: a.codigo,
          valor: Number.parseInt(a.valorTexto.trim(), 10),
          dado: a.dado,
          principal: a.principal,
        })),
      );
      setSalvo(true);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  if (!rascunho) {
    return (
      <section className="editor-atributos">
        <h2>Atributos</h2>
        {erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}
      </section>
    );
  }

  return (
    <section className="editor-atributos">
      <h2>Atributos</h2>
      {erro && <p role="alert">{erro}</p>}
      {salvo && <p role="status">Atributos salvos.</p>}
      <div className="atributos-grade">
        {rascunho.map((atributo) => (
          <div key={atributo.codigo} className={`atributo-card${atributo.principal ? ' atributo-card--principal' : ''}`}>
            <span className="atributo-card__codigo">{atributo.codigo}</span>
            <label className="atributo-card__campo">
              <span>Valor</span>
              <input
                type="text"
                inputMode="numeric"
                value={atributo.valorTexto}
                onChange={(evento) => atualizar(atributo.codigo, { valorTexto: evento.target.value })}
              />
            </label>
            <label className="atributo-card__campo">
              <span>Dado</span>
              <select
                value={atributo.dado}
                onChange={(evento) => atualizar(atributo.codigo, { dado: evento.target.value })}
              >
                <option value="">—</option>
                {DADOS.map((dado) => (
                  <option key={dado} value={dado}>
                    {dado}
                  </option>
                ))}
              </select>
            </label>
            <label className="atributo-card__principal">
              <input
                type="checkbox"
                checked={atributo.principal}
                onChange={(evento) => atualizar(atributo.codigo, { principal: evento.target.checked })}
              />
              Principal
            </label>
          </div>
        ))}
      </div>
      <button type="button" className="botao--primario" disabled={salvando} onClick={handleSalvar}>
        {salvando ? 'Salvando...' : 'Salvar atributos'}
      </button>
    </section>
  );
}
