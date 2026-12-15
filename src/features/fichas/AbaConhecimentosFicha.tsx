import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { EditorTextoImagem } from '../texto/EditorTextoImagem';
import { extrairIdsMidia } from '../texto/textoImagem';
import type { Papel } from '../auth/papel';

export type ConhecimentoFicha = {
  id: string;
  titulo: string;
  conteudo_md: string;
  origem: 'mestre' | 'jogador';
};

// F7.1: o jogador cria, edita e apaga os próprios conhecimentos (a RLS de
// conhecimentos e de midia_referencias decide de verdade; aqui só a UI
// decide quem vê os botões — o dono com ficha ativa; o mestre só lê).

async function salvarConhecimento(
  personagemId: string,
  conhecimento: { id?: string; titulo: string; conteudo_md: string },
): Promise<string> {
  const titulo = conhecimento.titulo.trim();
  if (!titulo) throw new Error('O título do conhecimento não pode ficar vazio.');

  let id = conhecimento.id;
  if (id) {
    const { data, error } = await supabase
      .from('conhecimentos')
      .update({ titulo, conteudo_md: conhecimento.conteudo_md })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('O conhecimento não foi encontrado ou não pode ser editado.');
  } else {
    const { data, error } = await supabase
      .from('conhecimentos')
      .insert({ personagem_id: personagemId, titulo, conteudo_md: conhecimento.conteudo_md })
      .select('id')
      .single();
    if (error) throw error;
    id = data.id;
  }

  // As imagens embutidas (midia:ID) viram referências de mídia da origem
  // 'conhecimento' — é o que libera a imagem para o dono e o mestre.
  const { error: erroRefs } = await supabase.rpc('sincronizar_referencias_midia', {
    p_origem_tipo: 'conhecimento',
    p_origem_id: id,
    p_midia_ids: extrairIdsMidia(conhecimento.conteudo_md),
  });
  if (erroRefs) throw erroRefs;
  return id;
}

async function apagarConhecimento(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('conhecimentos')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('O conhecimento não foi encontrado ou não pode ser apagado.');
}

export async function buscarConhecimentosFicha(personagemId: string): Promise<ConhecimentoFicha[]> {
  const [conhecimentos, liberacoes] = await Promise.all([
    supabase
      .from('conhecimentos')
      .select('id, titulo, conteudo_md')
      .eq('personagem_id', personagemId)
      .order('titulo')
      .order('id'),
    supabase
      .from('liberacoes_lore')
      .select('no_id, nos_lore(titulo)')
      .eq('personagem_id', personagemId)
      .order('no_id'),
  ]);

  if (conhecimentos.error) throw conhecimentos.error;
  if (liberacoes.error) throw liberacoes.error;

  const doMestre: ConhecimentoFicha[] = (liberacoes.data ?? [])
    .map((liberacao): ConhecimentoFicha | null => {
      const no = liberacao.nos_lore as { titulo: string } | { titulo: string }[] | null;
      const titulo = Array.isArray(no) ? no[0]?.titulo : no?.titulo;
      return titulo
        ? { id: `lore-${liberacao.no_id}`, titulo, conteudo_md: '', origem: 'mestre' }
        : null;
    })
    .filter((item): item is ConhecimentoFicha => item !== null);

  const doJogador: ConhecimentoFicha[] = (conhecimentos.data ?? []).map((conhecimento) => ({
    id: conhecimento.id,
    titulo: conhecimento.titulo,
    conteudo_md: conhecimento.conteudo_md,
    origem: 'jogador',
  }));

  return [...doMestre, ...doJogador];
}

type EdicaoConhecimento = {
  id?: string;
  titulo: string;
  conteudo_md: string;
};

export function AbaConhecimentosFicha({
  personagemId,
  papel,
  email,
}: {
  personagemId: string;
  papel: Papel;
  email: string;
}) {
  const [conhecimentos, setConhecimentos] = useState<ConhecimentoFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<EdicaoConhecimento | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  // Só o dono edita (a ficha do jogador é sempre a dele); o mestre lê.
  const podeEditar = papel === 'jogador';

  const carregar = useCallback(() => {
    buscarConhecimentosFicha(personagemId)
      .then(setConhecimentos)
      .catch((falha: unknown) =>
        setErro(falha instanceof Error ? falha.message : String(falha)),
      );
  }, [personagemId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function salvar() {
    if (!edicao) return;
    setSalvando(true);
    setErro(null);
    try {
      await salvarConhecimento(personagemId, edicao);
      setEdicao(null);
      setEditandoId(null);
      carregar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  async function apagar(conhecimento: ConhecimentoFicha) {
    if (!window.confirm(`Apagar o conhecimento "${conhecimento.titulo}"?`)) return;
    setErro(null);
    try {
      await apagarConhecimento(conhecimento.id);
      carregar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    }
  }

  if (erro && !conhecimentos) {
    return (
      <section className="aba-conhecimentos">
        <p className="mensagem-erro" role="alert">Não foi possível carregar os conhecimentos: {erro}</p>
      </section>
    );
  }
  if (!conhecimentos) {
    return (
      <section className="aba-conhecimentos">
        <p className="texto-suave">Carregando conhecimentos...</p>
      </section>
    );
  }

  const doMestre = conhecimentos.filter((c) => c.origem === 'mestre');
  const doJogador = conhecimentos.filter((c) => c.origem === 'jogador');

  return (
    <section className="aba-conhecimentos">
      <h2>Conhecimentos</h2>
      {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
      {conhecimentos.length === 0 && <p className="texto-suave">Nenhum conhecimento.</p>}
      {doMestre.length > 0 && (
        <section className="aba-conhecimentos__grupo">
          <h3>Liberados pelo mestre</h3>
          <ul className="aba-conhecimentos__lista">
            {doMestre.map((conhecimento) => (
              <li key={conhecimento.id} className="aba-conhecimentos__item">
                <h4>{conhecimento.titulo}</h4>
                <p className="texto-suave">Referência da lore — abra o documento na aba Lore.</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {doJogador.length > 0 && (
        <section className="aba-conhecimentos__grupo">
          <h3>Criados pelo jogador</h3>
          <ul className="aba-conhecimentos__lista">
            {doJogador.map((conhecimento) =>
              editandoId === conhecimento.id && edicao ? (
                <li key={conhecimento.id} className="aba-conhecimentos__item">
                  <FormularioConhecimento
                    edicao={edicao}
                    aoMudar={setEdicao}
                    email={email}
                    papel={papel}
                    salvando={salvando}
                    aoSalvar={salvar}
                    aoCancelar={() => {
                      setEdicao(null);
                      setEditandoId(null);
                    }}
                  />
                </li>
              ) : (
                <li key={conhecimento.id} className="aba-conhecimentos__item">
                  <h4>{conhecimento.titulo}</h4>
                  {conhecimento.conteudo_md.trim() !== '' && (
                    <MarkdownTexto>{conhecimento.conteudo_md}</MarkdownTexto>
                  )}
                  {podeEditar && (
                    <span className="aba-conhecimentos__acoes">
                      <button
                        type="button"
                        className="botao--secundario botao--pequeno"
                        onClick={() => {
                          setEdicao({
                            id: conhecimento.id,
                            titulo: conhecimento.titulo,
                            conteudo_md: conhecimento.conteudo_md,
                          });
                          setEditandoId(conhecimento.id);
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="botao--secundario botao--pequeno"
                        onClick={() => void apagar(conhecimento)}
                      >
                        Apagar
                      </button>
                    </span>
                  )}
                </li>
              ),
            )}
          </ul>
        </section>
      )}
      {podeEditar && edicao === null && (
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          onClick={() => {
            setEdicao({ titulo: '', conteudo_md: '' });
            setEditandoId(null);
          }}
        >
          Novo conhecimento
        </button>
      )}
      {podeEditar && edicao !== null && editandoId === null && (
        <FormularioConhecimento
          edicao={edicao}
          aoMudar={setEdicao}
          email={email}
          papel={papel}
          salvando={salvando}
          aoSalvar={salvar}
          aoCancelar={() => setEdicao(null)}
        />
      )}
    </section>
  );
}

function FormularioConhecimento({
  edicao,
  aoMudar,
  email,
  papel,
  salvando,
  aoSalvar,
  aoCancelar,
}: {
  edicao: EdicaoConhecimento;
  aoMudar: (edicao: EdicaoConhecimento) => void;
  email: string;
  papel: Papel;
  salvando: boolean;
  aoSalvar: () => void;
  aoCancelar: () => void;
}) {
  return (
    <form
      className="lore-form"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (edicao.titulo.trim()) aoSalvar();
      }}
    >
      <label className="campo">
        <span>Título</span>
        <input
          type="text"
          required
          value={edicao.titulo}
          onChange={(evento) => aoMudar({ ...edicao, titulo: evento.target.value })}
        />
      </label>
      <label className="campo">
        <span>Conteúdo (markdown — /imagem ou a biblioteca para embutir imagem)</span>
        <EditorTextoImagem
          valor={edicao.conteudo_md}
          onChange={(conteudo_md) => aoMudar({ ...edicao, conteudo_md })}
          email={email}
          papel={papel}
          rotulo="Conteúdo"
          linhas={10}
        />
      </label>
      <button type="submit" className="botao--primario botao--pequeno" disabled={salvando || !edicao.titulo.trim()}>
        {salvando ? 'Salvando...' : 'Salvar'}
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar} disabled={salvando}>
        Cancelar
      </button>
    </form>
  );
}
