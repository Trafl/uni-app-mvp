import { useCallback, useEffect, useRef, useState } from 'react';
import { ComandoLink, type ComandoLinkHandle } from '../links/ComandoLink';
import { DicaMarkdown } from '../texto/DicaMarkdown';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { Paginacao } from '../../shared/Paginacao';
import { obterPagina, textoContagem } from '../../shared/paginacaoLista';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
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
import { AvisoSessao, DialogoPararDeAvisar } from './AvisoSessao';
import { FormularioGuia } from './FormularioGuia';
import {
  camposDoGuia,
  camposMudaram,
  dataNaLista,
  filtrarGuias,
  ordenarGuias,
  sessaoPassou,
  type CamposGuia,
} from './regrasGuia';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { Secao } from '../../ui/Secao';
import './Guia.css';

// F8.1 — guia da aventura (só mestre): um guia por sessão, seções editáveis
// com links '/' e checklist marcável. Jogador não vê nada (RLS).
// F18.1 — data e hora opcionais, e o aviso da sessão aos jogadores.
// F18.2 — o lembrete automático, no tempo que o mestre escolher.

const CAMPOS_VAZIOS: CamposGuia = { titulo: '', data: '', hora: '' };

export function AbaGuiaMestre({ email }: { email: string }) {
  const [guias, setGuias] = useState<GuiaSessao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [guiaId, setGuiaId] = useState<string | null>(null);
  const [novo, setNovo] = useState<CamposGuia>(CAMPOS_VAZIOS);

  const [detalhe, setDetalhe] = useState<GuiaDetalhe | null>(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [acaoPendente, setAcaoPendente] = useState(false);
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);

  const carregar = useCallback(async () => {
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
      const secoes = await buscarSecoesGuia(id);
      const itens = await buscarItensChecklist(secoes.map((s) => s.id));
      setDetalhe({ guiaId: id, secoes, itens });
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

  // Título, data, hora e aviso mudam só a linha: recarregar tudo perderia o que o
  // mestre está escrevendo nas seções.
  const trocarNaLista = useCallback((mudado: GuiaSessao) => {
    setGuias((lista) => ordenarGuias(lista.map((g) => (g.id === mudado.id ? mudado : g))));
  }, []);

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

      <Secao titulo="Novo guia" nivelTitulo={3} className="moldura-joias guia-secao">
        <FormularioGuia
          campos={novo}
          onMudar={setNovo}
          exemplo="Sessão 13 — O moinho velho"
          onEnviar={() =>
            void executar(async () => {
              const criado = await criarGuia(novo);
              setNovo(CAMPOS_VAZIOS);
              setGuiaId(criado.id);
            })
          }
        >
          <button type="submit" className="botao--primario" disabled={acaoPendente}>
            Criar guia
          </button>
        </FormularioGuia>
      </Secao>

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
        <Secao titulo="Guias" nivelTitulo={3} className="moldura-joias guia-secao">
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
        </Secao>
      )}

      {guia && (
        <DetalheGuia
          key={guia.id}
          guia={guia}
          detalhe={detalhe?.guiaId === guia.id && !carregandoDetalhe ? detalhe : null}
          email={email}
          executando={acaoPendente}
          onExecutar={executar}
          onMudou={trocarNaLista}
          onApagar={async () => {
            await apagarGuia(guia.id);
            setGuiaId(null);
            await carregar();
          }}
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
// título sem diferenciar acentos e paginação de 20 (F0.9). Os guias sem data
// ficam no fim, no grupo "Sem data" (F18.1).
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
  const filtrados = filtrarGuias(guias, busca);
  const { itens: paginaItens, pagina: paginaAtual, totalPaginas } = obterPagina(
    filtrados,
    pagina,
  );
  const maisRecenteId = guias.find((g) => g.data)?.id ?? null;
  const comData = paginaItens.filter((g) => g.data);
  const semData = paginaItens.filter((g) => !g.data);

  const linha = (g: GuiaSessao) => (
    <li key={g.id} className="guia-lista__linha">
      <button
        type="button"
        className={g.id === guiaId ? 'guia-item guia-item--ativo' : 'guia-item'}
        aria-expanded={g.id === guiaId}
        onClick={() => onSelecionar(g.id)}
      >
        <span className="guia-item__texto">
          <strong>{g.titulo}</strong>
          {g.data && (
            <span className="guia-item__data">
              {dataNaLista(g)}
              {g.id === maisRecenteId && <span className="guia-destaque"> · mais recente</span>}
            </span>
          )}
        </span>
      </button>
      <div className="guia-lista__pe">
        {g.aviso_em && <span className="guia-avisado">Jogadores avisados</span>}
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          aria-label={`Duplicar ${g.titulo}`}
          disabled={executando}
          onClick={() => onDuplicar(g.id)}
        >
          Duplicar
        </button>
      </div>
    </li>
  );

  return (
    <>
      <p role="status" className="guia-contagem">
        {textoContagem(filtrados.length, guias.length, busca.trim() !== '', { um: 'guia', varios: 'guias' })}
      </p>
      {filtrados.length === 0 && (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="guia" tamanho={48} />}
          mensagem="Nenhum guia encontrado para a busca."
        />
      )}
      {comData.length > 0 && (
        <ul className="guia-lista" aria-label="Guias com data">{comData.map(linha)}</ul>
      )}
      {semData.length > 0 && (
        <>
          <h4 id="guias-sem-data" className="guia-grupo">Sem data</h4>
          <ul className="guia-lista" aria-labelledby="guias-sem-data">{semData.map(linha)}</ul>
        </>
      )}
      <Paginacao pagina={paginaAtual} totalPaginas={totalPaginas} aoMudar={onMudarPagina} />
    </>
  );
}

type GuiaDetalhe = {
  guiaId: string;
  secoes: SecaoGuia[];
  itens: ItemChecklist[];
};

function DetalheGuia({
  guia,
  detalhe,
  email,
  executando,
  onExecutar,
  onMudou,
  onApagar,
  onAdicionarSecao,
}: {
  guia: GuiaSessao;
  /** Nulo enquanto as seções carregam. */
  detalhe: GuiaDetalhe | null;
  email: string;
  executando: boolean;
  onExecutar: (acao: () => Promise<unknown>) => void;
  onMudou: (guia: GuiaSessao) => void;
  onApagar: () => Promise<void>;
  onAdicionarSecao: (tipo: TipoSecaoGuia) => void;
}) {
  const [campos, setCampos] = useState(() => camposDoGuia(guia));
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState('');
  const [avisoDesligado, setAvisoDesligado] = useState(false);
  const [dialogo, setDialogo] = useState<'parar' | 'apagar' | null>(null);
  const ref = useRef<HTMLElement>(null);
  const secoes = detalhe?.secoes ?? [];
  const tiposPresentes = new Set(secoes.map((s) => s.tipo));
  const tiposFaltando = detalhe ? TIPOS_SECAO_GUIA.filter((t) => !tiposPresentes.has(t)) : [];
  const avisoValendo = guia.aviso_em !== null && !sessaoPassou(guia);

  // O guia abre embaixo da lista: a tela vai até ele.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'start' });
  }, []);

  async function gravar(desligarAviso: boolean) {
    const gravado = await atualizarGuia(guia.id, campos, desligarAviso);
    setCampos(camposDoGuia(gravado));
    setAvisoDesligado(desligarAviso && avisoValendo);
    setSalvo(true);
    onMudou(gravado);
  }

  async function salvar() {
    setErro('');
    const semSessao = !campos.data || !campos.hora;
    // A sessão sai do cartão dos jogadores: pede a mesma confirmação da chave.
    if (avisoValendo && semSessao) {
      setDialogo('parar');
      return;
    }
    setSalvando(true);
    try {
      await gravar(guia.aviso_em !== null && semSessao);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar o guia.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <article ref={ref} className="guia-detalhe moldura-joias" aria-labelledby="guia-aberto">
      <h3 id="guia-aberto" className="guia-detalhe__titulo">{guia.titulo}</h3>
      <FormularioGuia
        campos={campos}
        onMudar={(novos) => {
          setSalvo(false);
          setCampos(novos);
        }}
        onEnviar={() => void salvar()}
      >
        <button type="submit" className="botao--primario" disabled={salvando}>
          Salvar
        </button>
        <button type="button" className="botao--perigo" onClick={() => setDialogo('apagar')}>
          Apagar guia
        </button>
        <span role="status" className="guia-form__salvo">{salvo ? 'Guia salvo.' : ''}</span>
      </FormularioGuia>
      {erro && <p role="alert" className="guia-form__erro">{erro}</p>}

      <AvisoSessao
        guia={guia}
        porSalvar={camposMudaram(campos, guia)}
        acabouDeDesligar={avisoDesligado}
        onMudou={(mudado, desligou) => {
          setAvisoDesligado(desligou);
          onMudou(mudado);
        }}
      />
      <DialogoPararDeAvisar
        aberto={dialogo === 'parar'}
        onConfirmar={() => gravar(true)}
        onFechar={() => setDialogo(null)}
      />
      <DialogoConfirmacao
        aberto={dialogo === 'apagar'}
        titulo="Apagar este guia?"
        rotuloConfirmar="Apagar guia"
        rotuloOcupado="Apagando..."
        onConfirmar={onApagar}
        onFechar={() => setDialogo(null)}
      >
        <p>O guia "{guia.titulo}" e as seções dele são apagados.</p>
        {avisoValendo && (
          <p className="dialogo__aviso">
            A sessão sai de "Próxima sessão" na Ficha dos jogadores, e o lembrete é cancelado.
          </p>
        )}
      </DialogoConfirmacao>

      {!detalhe && <EstadoCarregando mensagem="Carregando guia..." />}
      {secoes.map((secao) => (
        <SecaoGuiaEditor
          key={secao.id}
          secao={secao}
          itens={detalhe!.itens.filter((i) => i.secao_id === secao.id)}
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
      nivelTitulo={4}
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
