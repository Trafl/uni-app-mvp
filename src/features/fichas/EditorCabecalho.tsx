import { useEffect, useState } from 'react';
import {
  apagarCampoCabecalho,
  buscarCamposCabecalho,
  criarCampoCabecalho,
  salvarCampoCabecalho,
  type CampoCabecalho,
} from './cabecalho';

type Props = {
  personagemId: string;
};

export function EditorCabecalho({ personagemId }: Props) {
  const [campos, setCampos] = useState<CampoCabecalho[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [novo, setNovo] = useState({ chave: '', valor: '' });

  useEffect(() => {
    let ativo = true;
    buscarCamposCabecalho(personagemId)
      .then((lista) => {
        if (ativo) setCampos(lista);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  async function executar(chave: string, acao: () => Promise<void>) {
    setErro(null);
    setOcupado(chave);
    try {
      await acao();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setOcupado(null);
    }
  }

  function recarregar() {
    buscarCamposCabecalho(personagemId).then(setCampos).catch(() => undefined);
  }

  async function handleAdicionar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    await executar('novo', async () => {
      await criarCampoCabecalho(personagemId, novo.chave, novo.valor);
      setNovo({ chave: '', valor: '' });
      recarregar();
    });
  }

  if (!campos) {
    return (
      <section className="editor-cabecalho">
        <h2>Cabeçalho</h2>
        {erro ? <p role="alert">{erro}</p> : <p>Carregando...</p>}
      </section>
    );
  }

  return (
    <section className="editor-cabecalho">
      <h2>Cabeçalho</h2>
      {erro && <p role="alert">{erro}</p>}
      {campos.length === 0 && <p className="texto-suave">Nenhum campo de cabeçalho.</p>}
      <div className="cabecalho-grade">
        {campos.map((campo) => (
          <div key={campo.id} className="cabecalho-campo">
            <input
              type="text"
              placeholder="Chave"
              defaultValue={campo.chave}
              data-campo="chave"
              data-id={campo.id}
            />
            <input
              type="text"
              placeholder="Valor"
              defaultValue={campo.valor}
              data-campo="valor"
              data-id={campo.id}
            />
            <button
              type="button"
              className="botao--pequeno"
              disabled={ocupado === campo.id}
              onClick={(evento) => {
                const linha = evento.currentTarget.closest('.cabecalho-campo');
                const chave = linha?.querySelector<HTMLInputElement>('[data-campo="chave"]')?.value ?? '';
                const valor = linha?.querySelector<HTMLInputElement>('[data-campo="valor"]')?.value ?? '';
                void executar(campo.id, async () => {
                  await salvarCampoCabecalho(campo.id, chave, valor);
                  recarregar();
                });
              }}
            >
              Salvar
            </button>
            <button
              type="button"
              className="botao--pequeno botao--perigo"
              disabled={ocupado === campo.id}
              onClick={() =>
                void executar(campo.id, async () => {
                  await apagarCampoCabecalho(campo.id);
                  recarregar();
                })
              }
            >
              Apagar
            </button>
          </div>
        ))}
      </div>
      <form className="cabecalho-novo" onSubmit={handleAdicionar}>
        <input
          type="text"
          placeholder="Nova chave"
          required
          value={novo.chave}
          onChange={(evento) => setNovo((n) => ({ ...n, chave: evento.target.value }))}
        />
        <input
          type="text"
          placeholder="Valor"
          value={novo.valor}
          onChange={(evento) => setNovo((n) => ({ ...n, valor: evento.target.value }))}
        />
        <button type="submit" className="botao--pequeno" disabled={ocupado === 'novo'}>
          Adicionar campo
        </button>
      </form>
    </section>
  );
}
