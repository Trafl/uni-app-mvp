import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  apagarEntrada,
  apagarSecao,
  buscarSecoes,
  contarEntradas,
  criarEntrada,
  criarSecao,
  mensagemConfirmacaoApagarSecao,
  renomearSecao,
  salvarEntrada,
  salvarOrdemEntradas,
  salvarOrdemSecoes,
  type Entrada,
  type Secao,
  type SecaoComEntradas,
} from './secoes';
import { lerCamposEntrada } from './camposEntrada';
import { moverItem } from './ordenacaoLista';
import { EditorTextoImagem } from '../texto/EditorTextoImagem';
import type { Papel } from '../auth/papel';

type Props = {
  personagemId: string;
  email: string;
  papel: Papel;
};

type ArrastavelProps = {
  id: string;
  rotulo: string;
  tipo: 'secao' | 'entrada';
  children: ReactNode;
};

function Arrastavel({ id, rotulo, tipo, children }: ArrastavelProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <div
      className={`arrastavel arrastavel--${tipo}`}
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : undefined,
      }}
    >
      <button
        className="arrastavel__alca"
        type="button"
        aria-label={`Arrastar para reordenar ${rotulo}`}
        title={`Arrastar para reordenar ${rotulo}`}
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <div className="arrastavel__conteudo">{children}</div>
    </div>
  );
}

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

export function EditorSecoes({ personagemId, email, papel }: Props) {
  const [secoes, setSecoes] = useState<SecaoComEntradas[]>([]);
  const [nomeNovaSecao, setNomeNovaSecao] = useState('');
  const [novasEntradas, setNovasEntradas] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const sensores = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro(null);
    buscarSecoes(personagemId)
      .then((dados) => {
        if (ativo) setSecoes(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [personagemId, tentativa]);

  async function executar(acao: () => Promise<void>) {
    setErro(null);
    setSalvando(true);
    try {
      await acao();
      setSecoes(await buscarSecoes(personagemId));
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    } finally {
      setSalvando(false);
    }
  }

  function alterarSecao(secaoId: string, atualizar: (secao: SecaoComEntradas) => SecaoComEntradas) {
    setSecoes((atuais) => atuais.map((secao) => (secao.id === secaoId ? atualizar(secao) : secao)));
  }

  function alterarEntrada(secaoId: string, entradaId: string, atualizar: (entrada: Entrada) => Entrada) {
    alterarSecao(secaoId, (secao) => ({
      ...secao,
      entradas: secao.entradas.map((entrada) => (entrada.id === entradaId ? atualizar(entrada) : entrada)),
    }));
  }

  async function reordenarSecoes(evento: DragEndEvent) {
    if (!evento.over) return;
    const novasSecoes = moverItem(secoes, String(evento.active.id), String(evento.over.id));
    if (novasSecoes === secoes) return;
    await executar(() => salvarOrdemSecoes(novasSecoes.map((secao) => secao.id)));
  }

  async function reordenarEntradas(secao: SecaoComEntradas, evento: DragEndEvent) {
    if (!evento.over) return;
    const novasEntradas = moverItem(secao.entradas, String(evento.active.id), String(evento.over.id));
    if (novasEntradas === secao.entradas) return;
    await executar(() => salvarOrdemEntradas(novasEntradas.map((entrada) => entrada.id)));
  }

  function criarNovaSecao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void executar(async () => {
      await criarSecao(personagemId, nomeNovaSecao, secoes.length);
      setNomeNovaSecao('');
    });
  }

  function salvarNomeSecao(secao: Secao) {
    void executar(() => renomearSecao(secao.id, secao.nome));
  }

  function excluirSecao(secao: SecaoComEntradas) {
    void executar(async () => {
      const totalEntradas = await contarEntradas(secao.id);
      if (!window.confirm(mensagemConfirmacaoApagarSecao(secao.nome, totalEntradas))) return;
      await apagarSecao(secao.id);
    });
  }

  function criarNovaEntrada(secao: SecaoComEntradas, evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void executar(async () => {
      await criarEntrada(secao.id, novasEntradas[secao.id] ?? '', secao.entradas.length);
      setNovasEntradas((atuais) => ({ ...atuais, [secao.id]: '' }));
    });
  }

  function salvarDadosEntrada(entrada: Entrada) {
    void executar(() =>
      salvarEntrada(entrada.id, entrada.titulo, entrada.descricao_md, lerCamposEntrada(entrada.campos)),
    );
  }

  function alterarCampoEntrada(
    secaoId: string,
    entrada: Entrada,
    indice: number,
    campo: 'chave' | 'valor',
    valor: string,
  ) {
    const campos = lerCamposEntrada(entrada.campos);
    alterarEntrada(secaoId, entrada.id, (atual) => ({
      ...atual,
      campos: campos.map((item, posicao) => (posicao === indice ? { ...item, [campo]: valor } : item)),
    }));
  }

  function adicionarCampoEntrada(secaoId: string, entrada: Entrada) {
    const campos = lerCamposEntrada(entrada.campos);
    alterarEntrada(secaoId, entrada.id, (atual) => ({
      ...atual,
      campos: [...campos, { chave: '', valor: '' }],
    }));
  }

  function removerCampoEntrada(secaoId: string, entrada: Entrada, indice: number) {
    const campos = lerCamposEntrada(entrada.campos);
    alterarEntrada(secaoId, entrada.id, (atual) => ({
      ...atual,
      campos: campos.filter((_, posicao) => posicao !== indice),
    }));
  }

  function excluirEntrada(entrada: Entrada) {
    if (!window.confirm(`Apagar a entrada ${entrada.titulo}?`)) return;
    void executar(() => apagarEntrada(entrada.id));
  }

  if (carregando) {
    return (
      <section className="editor-secoes" aria-label="Seções da ficha">
        <p className="texto-suave">Carregando seções...</p>
      </section>
    );
  }

  return (
    <section className="editor-secoes" aria-label="Seções da ficha">
      <header className="editor-secoes__cabecalho">
        <div>
          <span className="sobretitulo">Organização da ficha</span>
          <h3>Seções</h3>
        </div>
        <p className="texto-suave">
          Separe as informações do personagem em seções e arraste-as para mudar a ordem.
        </p>
      </header>
      {erro && (
        <div className="mensagem-erro" role="alert">
          <p>Não foi possível concluir a operação: {erro}</p>
          <button
            className="botao--pequeno"
            type="button"
            onClick={() => setTentativa((valor) => valor + 1)}
          >
            Tentar novamente
          </button>
        </div>
      )}
      <form className="form-criar-secao" onSubmit={criarNovaSecao}>
        <label className="campo">
          <span>Nova seção</span>
          <input
            value={nomeNovaSecao}
            onChange={(evento) => setNomeNovaSecao(evento.target.value)}
            placeholder="Ex.: História, Equipamentos, Relações"
            required
          />
        </label>
        <button className="botao--primario" type="submit" disabled={salvando}>
          Criar seção
        </button>
      </form>
      {secoes.length === 0 && (
        <p className="estado-vazio">Ainda não há seções. Crie a primeira acima.</p>
      )}
      <DndContext
        sensors={sensores}
        collisionDetection={closestCenter}
        onDragEnd={(evento) => void reordenarSecoes(evento)}
      >
        <SortableContext items={secoes.map((secao) => secao.id)} strategy={verticalListSortingStrategy}>
          <div className="lista-secoes">
            {secoes.map((secao) => (
              <Arrastavel
                key={secao.id}
                id={secao.id}
                rotulo={`seção ${secao.nome}`}
                tipo="secao"
              >
                <article className="secao-card">
                  <form
                    className="secao-card__cabecalho"
                    onSubmit={(evento) => {
                      evento.preventDefault();
                      salvarNomeSecao(secao);
                    }}
                  >
                    <div className="secao-card__nome">
                      <label className="campo">
                        <span>Nome da seção</span>
                        <input
                          value={secao.nome}
                          onChange={(evento) =>
                            alterarSecao(secao.id, (atual) => ({ ...atual, nome: evento.target.value }))
                          }
                          required
                        />
                      </label>
                      <button
                        className="botao--primario botao--pequeno"
                        type="submit"
                        disabled={salvando}
                      >
                        Salvar nome
                      </button>
                    </div>
                    <button
                      className="botao--perigo botao--pequeno"
                      type="button"
                      disabled={salvando}
                      onClick={() => excluirSecao(secao)}
                    >
                      Apagar seção
                    </button>
                  </form>
                  <div className="secao-card__corpo">
                    <div className="secao-card__subcabecalho">
                      <div>
                        <h4>Entradas ({secao.entradas.length})</h4>
                        <p className="texto-suave">Arraste cada entrada para reorganizar esta seção.</p>
                      </div>
                      <form
                        className="form-criar-entrada"
                        onSubmit={(evento) => criarNovaEntrada(secao, evento)}
                      >
                        <label className="campo">
                          <span>Nova entrada</span>
                          <input
                            value={novasEntradas[secao.id] ?? ''}
                            onChange={(evento) =>
                              setNovasEntradas((atuais) => ({ ...atuais, [secao.id]: evento.target.value }))
                            }
                            placeholder="Ex.: Rapidez"
                            required
                          />
                        </label>
                        <button className="botao--primario botao--pequeno" type="submit" disabled={salvando}>
                          Criar entrada
                        </button>
                      </form>
                    </div>
                    {secao.entradas.length === 0 ? (
                      <p className="estado-vazio">Esta seção ainda não tem entradas.</p>
                    ) : (
                      <DndContext
                        sensors={sensores}
                        collisionDetection={closestCenter}
                        onDragEnd={(evento) => void reordenarEntradas(secao, evento)}
                      >
                        <SortableContext
                          items={secao.entradas.map((entrada) => entrada.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="lista-entradas">
                            {secao.entradas.map((entrada, indice) => (
                              <Arrastavel
                                key={entrada.id}
                                id={entrada.id}
                                rotulo={`entrada ${entrada.titulo}`}
                                tipo="entrada"
                              >
                                <form
                                  className="entrada-card"
                                  onSubmit={(evento) => {
                                    evento.preventDefault();
                                    salvarDadosEntrada(entrada);
                                  }}
                                >
                                  <header className="entrada-card__cabecalho">
                                    <div>
                                      <span className="sobretitulo">Entrada {indice + 1}</span>
                                      <h5>{entrada.titulo}</h5>
                                    </div>
                                  </header>
                                  <label className="campo">
                                    <span>Título</span>
                                    <input
                                      value={entrada.titulo}
                                      onChange={(evento) =>
                                        alterarEntrada(secao.id, entrada.id, (atual) => ({
                                          ...atual,
                                          titulo: evento.target.value,
                                        }))
                                      }
                                      required
                                    />
                                  </label>
                                  <div className="campos-entrada">
                                    <div className="campos-entrada__cabecalho">
                                      <h6>Campos extras</h6>
                                      <button
                                        className="botao--pequeno"
                                        type="button"
                                        disabled={salvando}
                                        onClick={() => adicionarCampoEntrada(secao.id, entrada)}
                                      >
                                        Adicionar campo
                                      </button>
                                    </div>
                                    {lerCamposEntrada(entrada.campos).length === 0 && (
                                      <p className="texto-suave">Sem campos extras nesta entrada.</p>
                                    )}
                                    {lerCamposEntrada(entrada.campos).map((campo, campoIndice) => (
                                      <div className="campo-entrada" key={`${entrada.id}-campo-${campoIndice}`}>
                                        <label className="campo">
                                          <span>Chave</span>
                                          <input
                                            value={campo.chave}
                                            onChange={(evento) =>
                                              alterarCampoEntrada(
                                                secao.id,
                                                entrada,
                                                campoIndice,
                                                'chave',
                                                evento.target.value,
                                              )
                                            }
                                          />
                                        </label>
                                        <label className="campo">
                                          <span>Valor</span>
                                          <input
                                            value={campo.valor}
                                            onChange={(evento) =>
                                              alterarCampoEntrada(
                                                secao.id,
                                                entrada,
                                                campoIndice,
                                                'valor',
                                                evento.target.value,
                                              )
                                            }
                                          />
                                        </label>
                                        <button
                                          className="botao--perigo botao--pequeno"
                                          type="button"
                                          disabled={salvando}
                                          onClick={() =>
                                            removerCampoEntrada(secao.id, entrada, campoIndice)
                                          }
                                        >
                                          Remover
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                  <EditorTextoImagem
                                    valor={entrada.descricao_md}
                                    rotulo="Descrição"
                                    nome={`Descrição de ${entrada.titulo}`}
                                    email={email}
                                    papel={papel}
                                    desabilitado={salvando}
                                    linhas={4}
                                    placeholder="Descreva os detalhes desta entrada..."
                                    onChange={(descricao) =>
                                      alterarEntrada(secao.id, entrada.id, (atual) => ({
                                        ...atual,
                                        descricao_md: descricao,
                                      }))
                                    }
                                  />
                                  <div className="entrada-card__acoes">
                                    <button
                                      className="botao--perigo botao--pequeno"
                                      type="button"
                                      disabled={salvando}
                                      onClick={() => excluirEntrada(entrada)}
                                    >
                                      Apagar entrada
                                    </button>
                                    <button
                                      className="botao--primario botao--pequeno"
                                      type="submit"
                                      disabled={salvando}
                                    >
                                      Salvar alterações
                                    </button>
                                  </div>
                                </form>
                              </Arrastavel>
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>
                    )}
                  </div>
                </article>
              </Arrastavel>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
}
