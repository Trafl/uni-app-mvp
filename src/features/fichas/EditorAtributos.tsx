import { useEffect, useState } from 'react';
import { buscarAtributos, salvarAtributos, type AtributoFicha, type CodigoAtributo } from './atributos';

type Props = {
  personagemId: string;
};

type RascunhoAtributo = {
  codigo: CodigoAtributo;
  valorTexto: string;
  dado: string;
  destaque: boolean;
};

function paraRascunho(atributos: readonly AtributoFicha[]): RascunhoAtributo[] {
  return atributos.map((a) => ({
    codigo: a.codigo,
    valorTexto: String(a.valor),
    dado: a.dado,
    destaque: a.destaque,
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
          destaque: a.destaque,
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
          <div key={atributo.codigo} className={`atributo-card${atributo.destaque ? ' atributo-card--destaque' : ''}`}>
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
              <input
                type="text"
                maxLength={20}
                placeholder="D20"
                value={atributo.dado}
                onChange={(evento) => atualizar(atributo.codigo, { dado: evento.target.value })}
              />
            </label>
            <label className="atributo-card__destaque">
              <input
                type="checkbox"
                checked={atributo.destaque}
                onChange={(evento) => atualizar(atributo.codigo, { destaque: evento.target.checked })}
              />
              Destaque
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
