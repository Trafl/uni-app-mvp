import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { listarVersoes, restaurarVersao, salvarVersao, type VersaoFicha } from './versoes';

type Props = {
  personagemId: string;
  onRestaurado?: () => void;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
};

function formatarData(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EditorVersoes({ personagemId, onRestaurado, mostrarTitulo = true }: Props) {
  const [versoes, setVersoes] = useState<VersaoFicha[]>([]);
  const [nome, setNome] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState<'salvar' | string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setVersoes(await listarVersoes(personagemId));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as versões.');
    } finally {
      setCarregando(false);
    }
  }, [personagemId]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  async function handleSalvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setMensagem(null);
    setProcessando('salvar');
    try {
      await salvarVersao(personagemId, nome);
      setNome('');
      setMensagem('Versão salva.');
      await recarregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar a versão.');
    } finally {
      setProcessando(null);
    }
  }

  async function handleRestaurar(versao: VersaoFicha) {
    const rotulo = versao.nome ?? formatarData(versao.criadoEm);
    if (!window.confirm(`Restaurar a versão "${rotulo}"? O estado atual será salvo antes como "Antes de restaurar".`)) {
      return;
    }
    setErro(null);
    setMensagem(null);
    setProcessando(versao.id);
    try {
      await restaurarVersao(versao.id);
      setMensagem('Versão restaurada.');
      await recarregar();
      onRestaurado?.();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível restaurar a versão.');
    } finally {
      setProcessando(null);
    }
  }

  return (
    <section className="editor-versoes" aria-label="Versões da ficha">
      {mostrarTitulo && <h3>Versões</h3>}
      <form className="editor-versoes__salvar" onSubmit={(evento) => void handleSalvar(evento)}>
        <label className="campo" htmlFor="versao-nome">
          <span>Nome da versão (opcional)</span>
          <input
            id="versao-nome"
            value={nome}
            disabled={processando !== null}
            onChange={(evento) => setNome(evento.target.value)}
          />
        </label>
        <button className="botao--primario botao--pequeno" type="submit" disabled={processando !== null}>
          {processando === 'salvar' ? 'Salvando...' : 'Salvar versão'}
        </button>
      </form>
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {carregando && <p className="texto-suave" role="status">Carregando versões...</p>}
      {!carregando && versoes.length === 0 && (
        <p className="estado-vazio" role="status">Nenhuma versão salva ainda.</p>
      )}
      {!carregando && versoes.length > 0 && (
        <ul className="editor-versoes__lista">
          {versoes.map((versao) => (
            <li key={versao.id} className="editor-versoes__item">
              <div>
                <strong>{versao.nome ?? 'Sem nome'}</strong>
                <span className="texto-suave">{formatarData(versao.criadoEm)}</span>
              </div>
              <button
                type="button"
                className="botao--secundario botao--pequeno"
                disabled={processando !== null}
                onClick={() => void handleRestaurar(versao)}
              >
                {processando === versao.id ? 'Restaurando...' : 'Restaurar'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
