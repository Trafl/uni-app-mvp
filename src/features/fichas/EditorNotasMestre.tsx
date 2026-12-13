import { useEffect, useState, type FormEvent } from 'react';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { buscarNotaMestre, salvarNotaMestre } from './notasMestre';

type Props = {
  personagemId: string;
};

export function EditorNotasMestre({ personagemId }: Props) {
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);

  useEffect(() => {
    let ativo = true;
    buscarNotaMestre(personagemId)
      .then((conteudo) => {
        if (ativo) setTexto(conteudo);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as notas.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [personagemId]);

  async function handleSalvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSalvo(false);
    setSalvando(true);
    try {
      await salvarNotaMestre(personagemId, texto);
      setSalvo(true);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar as notas.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="bloco-texto" aria-label="Notas do mestre">
      <h4>Notas do mestre</h4>
      {carregando && <p className="texto-suave" role="status">Carregando notas...</p>}
      {!carregando && (
        <form onSubmit={(evento) => void handleSalvar(evento)}>
          <label className="campo" htmlFor="notas-mestre">
            <span>Notas do mestre (markdown)</span>
            <textarea
              id="notas-mestre"
              value={texto}
              rows={8}
              disabled={salvando}
              onChange={(evento) => {
                setTexto(evento.target.value);
                setSalvo(false);
              }}
            />
          </label>
          {texto.trim() !== '' && (
            <div className="editor-texto__previa">
              <span className="sobretitulo">Prévia</span>
              <MarkdownTexto>{texto}</MarkdownTexto>
            </div>
          )}
          {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
          <div className="bloco-texto__acoes">
            <button className="botao--primario botao--pequeno" type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar notas do mestre'}
            </button>
            {salvo && <span role="status">Notas salvas.</span>}
          </div>
        </form>
      )}
    </section>
  );
}
