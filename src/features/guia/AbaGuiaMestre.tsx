import { useCallback, useEffect, useRef, useState } from 'react';
import { ComandoLink, type ComandoLinkHandle } from '../links/ComandoLink';
import { DicaMarkdown } from '../texto/DicaMarkdown';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { Paginacao } from '../../shared/Paginacao';
import { obterPagina } from '../../shared/paginacaoLista';
import {
  ROTULO_SECAO_GUIA,
  TIPOS_SECAO_GUIA,
  adicionarItemChecklist,
  adicionarSecaoGuia,
  duplicarGuia,
  apagarGuia,
  apagarItemChecklist,
  apagarSecaoGuia,
  atualizarGuia,
  atualizarItemChecklist,
  buscarGuias,
  buscarItensChecklist,
  buscarSecoesGuia,
  criarGuia,
  salvarSecaoGuia,
  type GuiaSessao,
  type ItemChecklist,
  type SecaoGuia,
  type TipoSecaoGuia,
} from './guias';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { Secao } from '../../ui/Secao';
import './Guia.css';

// F8.1 — guia da aventura (só mestre): um guia por sessão, seções editáveis
// com links '/' e checklist marcável. Jogador não vê nada (RLS).

export function AbaGuiaMestre({ email }: { email: string }) {
  const [guias, setGuias] = useState<GuiaSessao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [guiaId, setGuiaId] = useState<string | null>(null);
  const [tituloNovo, setTituloNovo] = useState('');
  const [dataNova, setDataNova] = useState('');

  const [detalhe, setDetalhe] = useState<GuiaDetalhe | null>(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [acaoPendente, setAcaoPendente] = useState(false);
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setGuias(await buscarGuias());
      setErro('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar os guias.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const carregarDetalhe = useCallback(async (id: string) => {
    setCarregandoDetalhe(true);
    try {
      const [guia] = await buscarGuias().then((lista) => lista.filter((g) => g.id === id));
      if (!guia) throw new Error('O guia não foi encontrado.');
      const secoes = await buscarSecoesGuia(id);
      const itens = await buscarItensChecklist(secoes.map((s) => s.id));
      setDetalhe({ guia, secoes, itens });
      setErro('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar o guia.');
    } finally {
      setCarregandoDetalhe(false);
    }
  }, []);

  useEffect(() => {
    if (guiaId) void carregarDetalhe(guiaId);
    else setDetalhe(null);
  }, [guiaId, carregarDetalhe]);

  const executar = useCallback(
    async (acao: () => Promise<unknown>) => {
      if (acaoPendente) return;
      setAcaoPendente(true);
      try {
        await acao();
        await carregar();
        if (guiaId) await carregarDetalhe(guiaId);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'A ação falhou.');
      } finally {
        setAcaoPendente(false);
      }
    },
    [acaoPendente, carregar, carregarDetalhe, guiaId],
  );

  const guia = guias.find((g) => g.id === guiaId) ?? null;

  return (
    <section className="guia-mestre">
      <h2 className="guia-mestre__titulo">
        <IconePixel nome="guia" tamanho={24} />
        Guia da aventura
      </h2>
      <p className="texto-suave guia-mestre__descricao">
        Um guia por sessão: sinopse, objetivos, cenas, NPCs, lore, itens e
        checklist. O jogador não vê os guias.
      </p>
      {erro && (
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={erro}
          acoes={[
            {
              rotulo: 'Tentar de novo',
              onClick: () => {
                setErro('');
                void carregar();
                if (guiaId) void carregarDetalhe(guiaId);
              },
            },
          ]}
        />
      )}

      <form
        className="guia-novo"
        onSubmit={(evento) => {
          evento.preventDefault();
          void executar(async () => {
            const criado = await criarGuia(tituloNovo, dataNova);
            setTituloNovo('');
            setDataNova('');
            setGuiaId(criado.id);
          });
        }}
      >
        <label className="campo">
          <span>Novo guia — título</span>
          <input
            type="text"
            required
            value={tituloNovo}
            onChange={(evento) => setTituloNovo(evento.target.value)}
            placeholder="Sessão 12 — A queda da torre"
          />
        </label>
        <label className="campo">
          <span>Data da sessão</span>
          <input
            type="date"
            required
            value={dataNova}
            onChange={(evento) => setDataNova(evento.target.value)}
          />
        </label>
        <button type="submit" className="botao--primario botao--pequeno" disabled={acaoPendente}>
          Criar guia
        </button>
      </form>

      {carregando ? (
        <EstadoCarregando mensagem="Carregando guias..." />
      ) : guias.length === 0 ? (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="guia" tamanho={48} />}
          mensagem="Nenhum guia ainda. Crie o primeiro acima."
        />
      ) : (
        <>
          <label className="campo guia-busca">
            <span>Buscar guia</span>
            <input
              type="search"
              value={busca}
              onChange={(evento) => {
                setBusca(evento.target.value);
                setPagina(1);
              }}
              placeholder="Título do guia"
            />
          </label>
          <ListaGuias
            guias={guias}
            busca={busca}
            pagina={pagina}
            guiaId={guiaId}
            executando={acaoPendente}
            onSelecionar={(id) => setGuiaId(id === guiaId ? null : id)}
            onDuplicar={(id) =>
              executar(async () => {
                const copia = await duplicarGuia(id);
                setGuiaId(copia.id);
              })
            }
            onMudarPagina={setPagina}
          />
        </>
      )}

      {guia && (
        <DetalheGuia
          key={guia.id}
          guia={guia}
          detalhe={detalhe}
          carregando={carregandoDetalhe}
          email={email}
          executando={acaoPendente}
          onExecutar={executar}
          onApagar={() =>
            executar(async () => {
              if (!window.confirm(`Apagar o guia "${guia.titulo}"?`)) return;
              await apagarGuia(guia.id);
              setGuiaId(null);
            })
          }
          onAdicionarSecao={(tipo) =>
            executar(async () => {
              await adicionarSecaoGuia(guia.id, tipo);
            })
          }
        />
      )}
    </section>
  );
}

// F8.2 — lista por data (mais recente primeiro e em destaque), busca por
// título sem diferenciar acentos e paginação de 20 (F0.9).
function ListaGuias({
  guias,
  busca,
  pagina,
  guiaId,
  executando,
  onSelecionar,
  onDuplicar,
  onMudarPagina,
}: {
  guias: GuiaSessao[];
  busca: string;
  pagina: number;
  guiaId: string | null;
  executando: boolean;
  onSelecionar: (id: string) => void;
  onDuplicar: (id: string) => void;
  onMudarPagina: (pagina: number) => void;
}) {
  const termo = normalizar(busca);
  const filtrados = termo
    ? guias.filter((g) => normalizar(g.titulo).includes(termo))
    : guias;
  const { itens: paginaItens, pagina: paginaAtual, totalPaginas } = obterPagina(
    filtrados,
    pagina,
  );
  const maisRecenteId = guias[0]?.id ?? null;

  if (filtrados.length === 0) {
    return (
      <Estado
        tipo="vazio"
        titulo=""
        tamanho="pequeno"
        icone={<IconePixel nome="guia" tamanho={48} />}
        mensagem="Nenhum guia encontrado para a busca."
      />
    );
  }

  return (
    <>
      <ul className="guia-lista">
        {paginaItens.map((g) => (
          <li key={g.id} className="guia-lista__linha">
            <button
              type="button"
              className={
                g.id === guiaId ? 'guia-item guia-item--ativo' : 'guia-item'
              }
              onClick={() => onSelecionar(g.id)}
            >
              <strong>{g.titulo}</strong>
              <span className="texto-suave">
                {formatarData(g.data)}
                {g.id === maisRecenteId && <span className="guia-destaque"> · mais recente</span>}
              </span>
            </button>
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              disabled={executando}
              onClick={() => onDuplicar(g.id)}
            >
              Duplicar
            </button>
          </li>
        ))}
      </ul>
      <Paginacao pagina={paginaAtual} totalPaginas={totalPaginas} aoMudar={onMudarPagina} />
    </>
  );
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

type GuiaDetalhe = {
  guia: GuiaSessao;
  secoes: SecaoGuia[];
  itens: ItemChecklist[];
};

function DetalheGuia({
  guia,
  detalhe,
  carregando,
  email,
  executando,
  onExecutar,
  onApagar,
  onAdicionarSecao,
}: {
  guia: GuiaSessao;
  detalhe: GuiaDetalhe | null;
  carregando: boolean;
  email: string;
  executando: boolean;
  onExecutar: (acao: () => Promise<unknown>) => void;
  onApagar: () => void;
  onAdicionarSecao: (tipo: TipoSecaoGuia) => void;
}) {
  const [titulo, setTitulo] = useState(guia.titulo);
  const [data, setData] = useState(guia.data);
  const secoes = detalhe?.secoes ?? [];
  const tiposPresentes = new Set(secoes.map((s) => s.tipo));
  const tiposFaltando = TIPOS_SECAO_GUIA.filter((t) => !tiposPresentes.has(t));

  if (carregando || !detalhe) return <EstadoCarregando mensagem="Carregando guia..." />;

  return (
    <article className="guia-detalhe">
      <form
        className="guia-cabecalho"
        onSubmit={(evento) => {
          evento.preventDefault();
          onExecutar(async () => {
            await atualizarGuia(guia.id, { titulo: titulo.trim(), data });
          });
        }}
      >
        <label className="campo">
          <span>Título</span>
          <input type="text" required value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </label>
        <label className="campo">
          <span>Data da sessão</span>
          <input type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        <div className="guia-cabecalho__acoes">
          <button type="submit" className="botao--primario botao--pequeno" disabled={executando}>
            Salvar
          </button>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={onApagar}
            disabled={executando}
          >
            Apagar guia
          </button>
        </div>
      </form>

      {secoes.map((secao) => (
        <SecaoGuiaEditor
          key={secao.id}
          secao={secao}
          itens={detalhe.itens.filter((i) => i.secao_id === secao.id)}
          email={email}
          executando={executando}
          onExecutar={onExecutar}
          onApagarSecao={() =>
            onExecutar(async () => {
              await apagarSecaoGuia(secao.id, guia.id);
            })
          }
        />
      ))}

      {tiposFaltando.length > 0 && (
        <div className="guia-adicionar-secao">
          <label className="campo">
            <span>Adicionar seção</span>
            <select
              value=""
              onChange={(evento) => {
                const tipo = evento.target.value as TipoSecaoGuia;
                if (tipo) onAdicionarSecao(tipo);
              }}
              disabled={executando}
            >
              <option value="">Escolha...</option>
              {tiposFaltando.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {ROTULO_SECAO_GUIA[tipo]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </article>
  );
}

function SecaoGuiaEditor({
  secao,
  itens,
  email,
  executando,
  onExecutar,
  onApagarSecao,
}: {
  secao: SecaoGuia;
  itens: ItemChecklist[];
  email: string;
  executando: boolean;
  onExecutar: (acao: () => Promise<unknown>) => void;
  onApagarSecao: () => void;
}) {
  const [conteudo, setConteudo] = useState(secao.conteudo_md);
  const [seletorImagem, setSeletorImagem] = useState(false);
  const [visualizando, setVisualizando] = useState(false);
  const comandoRef = useRef<ComandoLinkHandle>(null);

  return (
    <Secao
      titulo={ROTULO_SECAO_GUIA[secao.tipo]}
      nivelTitulo={3}
      className="moldura-joias guia-secao"
      acoes={
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          onClick={onApagarSecao}
          disabled={executando}
        >
          Apagar seção
        </button>
      }
    >

      {secao.tipo === 'checklist' ? (
        <ChecklistEditor
          secaoId={secao.id}
          itens={itens}
          executando={executando}
          onExecutar={onExecutar}
        />
      ) : (
        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            onExecutar(async () => {
              await salvarSecaoGuia({ ...secao, conteudo_md: conteudo }, secao.guia_id);
            });
          }}
        >
          <div className="editor-md__barra">
            <button
              type="button"
              className={visualizando ? 'botao--secundario botao--pequeno' : 'botao--primario botao--pequeno'}
              onClick={() => setVisualizando(false)}
            >
              Editar
            </button>
            <button
              type="button"
              className={visualizando ? 'botao--primario botao--pequeno' : 'botao--secundario botao--pequeno'}
              onClick={() => setVisualizando(true)}
            >
              Visualizar
            </button>
          </div>
          {visualizando ? (
            <div className="editor-md__visualizacao" aria-label="Visualização da seção">
              <MarkdownTexto>{conteudo}</MarkdownTexto>
            </div>
          ) : (
            <>
              <label className="campo">
                <span>Conteúdo (markdown — digite / para linkar)</span>
                <ComandoLink
                  ref={comandoRef}
                  rows={6}
                  value={conteudo}
                  onChange={(evento) => setConteudo(evento.target.value)}
                />
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  onClick={() => setSeletorImagem(true)}
                >
                  Inserir imagem
                </button>
              </label>
              <DicaMarkdown />
            </>
          )}
          {seletorImagem && (
            <SeletorImagens
              email={email}
              papel="mestre"
              onFechar={() => setSeletorImagem(false)}
              onSelecionar={(imagemSel) => {
                comandoRef.current?.inserirMarkdown(`![${imagemSel.nome}](midia:${imagemSel.id})`);
                setSeletorImagem(false);
              }}
            />
          )}
          <button type="submit" className="botao--primario botao--pequeno" disabled={executando}>
            Salvar
          </button>
        </form>
      )}
    </Secao>
  );
}

function ChecklistEditor({
  secaoId,
  itens,
  executando,
  onExecutar,
}: {
  secaoId: string;
  itens: ItemChecklist[];
  executando: boolean;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const feitos = itens.filter((i) => i.feito).length;

  return (
    <div className="guia-checklist">
      <p className="texto-suave">
        {itens.length === 0
          ? 'Checklist vazio.'
          : `${feitos} de ${itens.length} concluídos.`}
      </p>
      <ul>
        {itens.map((item) => (
          <ItemChecklistLinha
            key={item.id}
            item={item}
            executando={executando}
            onExecutar={onExecutar}
          />
        ))}
      </ul>
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        disabled={executando}
        onClick={() =>
          onExecutar(async () => {
            await adicionarItemChecklist(secaoId);
          })
        }
      >
        Adicionar item
      </button>
    </div>
  );
}

function ItemChecklistLinha({
  item,
  executando,
  onExecutar,
}: {
  item: ItemChecklist;
  executando: boolean;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [texto, setTexto] = useState(item.texto);
  return (
    <li className="guia-checklist__item">
      <input
        type="checkbox"
        checked={item.feito}
        disabled={executando}
        aria-label={`Concluir ${item.texto}`}
        onChange={(evento) =>
          onExecutar(async () => {
            await atualizarItemChecklist({ id: item.id, texto: item.texto, feito: evento.target.checked });
          })
        }
      />
      <input
        type="text"
        value={texto}
        disabled={executando}
        aria-label={`Texto do item ${item.ordem + 1}`}
        onChange={(evento) => setTexto(evento.target.value)}
        onBlur={() => {
          const tratado = texto.trim();
          if (!tratado || tratado === item.texto) {
            setTexto(item.texto);
            return;
          }
          onExecutar(async () => {
            await atualizarItemChecklist({ id: item.id, texto: tratado, feito: item.feito });
          });
        }}
      />
      <button
        type="button"
        className="botao--secundario botao--pequeno"
        disabled={executando}
        aria-label={`Apagar item ${item.ordem + 1}`}
        onClick={() =>
          onExecutar(async () => {
            await apagarItemChecklist(item.id);
          })
        }
      >
        Apagar
      </button>
    </li>
  );
}

function formatarData(data: string): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  if (!ano || !mes || !dia) return data;
  return `${dia.toString().padStart(2, '0')}/${mes.toString().padStart(2, '0')}/${ano}`;
}
