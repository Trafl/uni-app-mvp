import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../shared/supabase';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { EditorTextoImagem } from '../texto/EditorTextoImagem';
import { extrairIdsMidia } from '../texto/textoImagem';
import { buscarNosLore, caminhoDoNo, textoDataNo } from '../lore/lore';
import { idsCobertosPorLiberacoes } from './loreLiberada';
import type { Papel } from '../auth/papel';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { Secao } from '../../ui/Secao';
import './Conhecimentos.css';
// O formulário usa .lore-form, que mora no CSS da área de lore.
import '../lore/Lore.css';

export type ConhecimentoFicha = {
  id: string;
  titulo: string;
  conteudo_md: string;
  origem: 'mestre' | 'jogador';
  // Referência viva da lore (F7.2): caminho e data do nó de origem.
  caminho?: string;
  data?: string;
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

// F7.2: os documentos da lore liberados para ESTA ficha, como referência
// viva — o conteúdo é o do momento da leitura, e a revogação tira o item
// da lista porque o RLS de nos_lore/liberacoes_lore esconde o nó.
// A cobertura é por ficha: 'so_no' libera só o nó; 'recursivo' libera o
// nó e todos os descendentes (o mesmo critério de no_liberado_para_mim).
async function buscarLoreLiberada(personagemId: string): Promise<ConhecimentoFicha[]> {
  const [liberacoes, nos] = await Promise.all([
    supabase.from('liberacoes_lore').select('*').eq('personagem_id', personagemId),
    buscarNosLore(),
  ]);
  if (liberacoes.error) throw liberacoes.error;

  const cobertos = idsCobertosPorLiberacoes(liberacoes.data ?? [], nos);

  return nos
    .filter((no) => no.tipo === 'documento' && cobertos.has(no.id))
    .map((no): ConhecimentoFicha => ({
      id: `lore-${no.id}`,
      titulo: no.titulo,
      conteudo_md: no.conteudo_md,
      origem: 'mestre',
      caminho: caminhoDoNo(no, nos),
      data: textoDataNo(no) || undefined,
    }))
    .sort((a, b) => (a.caminho ?? a.titulo).localeCompare(b.caminho ?? b.titulo, 'pt-BR'));
}

export async function buscarConhecimentosFicha(personagemId: string): Promise<ConhecimentoFicha[]> {
  const [conhecimentos, daLore] = await Promise.all([
    supabase
      .from('conhecimentos')
      .select('id, titulo, conteudo_md')
      .eq('personagem_id', personagemId)
      .order('titulo')
      .order('id'),
    buscarLoreLiberada(personagemId),
  ]);

  if (conhecimentos.error) throw conhecimentos.error;

  const doJogador: ConhecimentoFicha[] = (conhecimentos.data ?? []).map((conhecimento) => ({
    id: conhecimento.id,
    titulo: conhecimento.titulo,
    conteudo_md: conhecimento.conteudo_md,
    origem: 'jogador',
  }));

  return [...daLore, ...doJogador];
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
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar os conhecimentos: ${erro}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); carregar(); } }]}
        />
      </section>
    );
  }
  if (!conhecimentos) {
    return (
      <section className="aba-conhecimentos">
        <EstadoCarregando mensagem="Carregando conhecimentos..." />
      </section>
    );
  }

  const doMestre = conhecimentos.filter((c) => c.origem === 'mestre');
  const doJogador = conhecimentos.filter((c) => c.origem === 'jogador');

  return (
    <section className="aba-conhecimentos">
      <h2 className="aba-conhecimentos__titulo">
        <IconePixel nome="conhecimentos" tamanho={24} />
        Lore
      </h2>
      {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
      {conhecimentos.length === 0 && (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="conhecimentos" tamanho={48} />}
          mensagem={podeEditar ? 'Nenhum conhecimento. Crie um texto abaixo.' : 'Nenhum conhecimento.'}
        />
      )}
      {doMestre.length > 0 && (
        <Secao
          titulo="Liberados na lore"
          nivelTitulo={3}
          variante="invisivel"
          className="aba-conhecimentos__grupo"
        >
          <ul className="aba-conhecimentos__lista">
            {doMestre.map((conhecimento) => (
              <li key={conhecimento.id} className="aba-conhecimentos__item">
                <h4>{conhecimento.titulo}</h4>
                {(conhecimento.caminho || conhecimento.data) && (
                  <p className="texto-suave">
                    {[conhecimento.caminho, conhecimento.data].filter(Boolean).join(' · ')}
                  </p>
                )}
                {conhecimento.conteudo_md.trim() !== '' && (
                  <MarkdownTexto>{conhecimento.conteudo_md}</MarkdownTexto>
                )}
              </li>
            ))}
          </ul>
        </Secao>
      )}
      {doJogador.length > 0 && (
        <Secao
          titulo={papel === 'jogador' ? 'Seus textos' : 'Criados pelo jogador'}
          nivelTitulo={3}
          variante="invisivel"
          className="aba-conhecimentos__grupo"
        >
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
        </Secao>
      )}
      {podeEditar && edicao === null && (
        <button
          type="button"
          className="botao--secundario botao--pequeno aba-conhecimentos__novo"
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
      <div className="campo">
        <span>Conteúdo (markdown — /imagem ou a biblioteca para embutir imagem)</span>
        <EditorTextoImagem
          valor={edicao.conteudo_md}
          onChange={(conteudo_md) => aoMudar({ ...edicao, conteudo_md })}
          email={email}
          papel={papel}
          rotulo="Conteúdo"
          linhas={10}
        />
      </div>
      <button type="submit" className="botao--primario botao--pequeno" disabled={salvando || !edicao.titulo.trim()}>
        {salvando ? 'Salvando...' : 'Salvar'}
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar} disabled={salvando}>
        Cancelar
      </button>
    </form>
  );
}
