import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  aplicarPosicionamento,
  apagarPastaLore,
  atualizarNoLore,
  buscarImagensNos,
  buscarLiberacoes,
  buscarNosLore,
  calcularPosicionamento,
  caminhoDoNo,
  criarNoLore,
  eventosDaLinhaDoTempo,
  eventosSemData,
  liberarNos,
  montarArvoreLore,
  nosDaSubarvoreLore,
  pastasDestino,
  removerNoLore,
  revogarLiberacao,
  textoDataNo,
  type ImagemNo,
  type LiberacaoLore,
  type NoLore,
  type NoLoreArvore,
} from './lore';
import { LinhaDoTempo } from './LinhaDoTempo';
import { listarFichasPc, type FichaPcResumo } from '../fichas/fichasMestre';
import { ComandoLink, type ComandoLinkHandle } from '../links/ComandoLink';
import { DicaMarkdown } from '../texto/DicaMarkdown';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { ReferenciadoPor } from '../links/ReferenciadoPor';
import { sincronizarLinks } from '../links/links';
import { ImagemNoEditor } from './ImagemNoEditor';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { obterPagina } from '../../shared/paginacaoLista';
import { Paginacao } from '../../shared/Paginacao';
import { AbasSimples, type Aba as AbaUi } from '../../ui/Abas';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import './Lore.css';

// Aba Lore do mestre (spec 7.1/7.2/7.10, F6.2): árvore de pastas e
// documentos com criar, renomear, mover, editar conteúdo/data e apagar.
// Apagar pasta com documentos exige escolher o destino ou digitar o nome
// da pasta para confirmar a exclusão de tudo — quem executa é a função
// apagar_pasta, que devolve quantos documentos foram movidos/apagados.

type Edicao =
  | { tipo: 'renomear'; no: NoLore }
  | { tipo: 'data'; no: NoLore }
  | { tipo: 'conteudo'; no: NoLore }
  | { tipo: 'mover'; no: NoLore }
  | { tipo: 'apagar'; no: NoLore }
  | { tipo: 'liberar'; no: NoLore }
  | { tipo: 'imagem'; no: NoLore };

export function AbaLoreMestre({ email }: { email: string }) {
  const [nos, setNos] = useState<NoLore[] | null>(null);
  const [imagens, setImagens] = useState<Map<string, ImagemNo>>(new Map());
  const [pcs, setPcs] = useState<FichaPcResumo[]>([]);
  const [liberacoes, setLiberacoes] = useState<LiberacaoLore[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [novoEm, setNovoEm] = useState<{ paiId: string | null; tipo: 'pasta' | 'documento' } | null>(null);
  const [visao, setVisao] = useState<'arvore' | 'tempo'>('arvore');
  const [busca, setBusca] = useState('');
  const prefixo = `lore-visao-${useId().replace(/:/g, '')}`;

  const carregar = useCallback(() => {
    Promise.all([buscarNosLore(), listarFichasPc(), buscarLiberacoes()])
      .then(async ([listaNos, listaPcs, listaLiberacoes]) => {
        setNos(listaNos);
        setPcs(listaPcs);
        setLiberacoes(listaLiberacoes);
        setImagens(await buscarImagensNos(listaNos));
      })
      .catch((falha: unknown) =>
        setErro(falha instanceof Error ? falha.message : String(falha)),
      );
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const arvore = useMemo(() => montarArvoreLore(nos ?? []), [nos]);
  const todos = nos ?? [];
  const eventos = useMemo(() => eventosDaLinhaDoTempo(todos), [todos]);
  const semData = useMemo(() => eventosSemData(todos), [todos]);
  const arvorePorId = useMemo(() => {
    const mapa = new Map<string, NoLoreArvore>();
    const visitar = (lista: NoLoreArvore[]) =>
      lista.forEach((n) => {
        mapa.set(n.id, n);
        visitar(n.filhos);
      });
    visitar(arvore);
    return mapa;
  }, [arvore]);
  const resultadosBusca = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return [];
    return todos.filter((n) => n.titulo.toLowerCase().includes(termo));
  }, [busca, todos]);

  async function executar(acao: () => Promise<unknown>) {
    // Só fecha o formulário se ele ainda for o mesmo de quando a ação
    // começou — uma ação lenta não pode derrubar uma edição aberta depois.
    const edicaoInicio = edicao;
    const novoInicio = novoEm;
    setErro(null);
    try {
      await acao();
      setEdicao((atual) => (atual === edicaoInicio ? null : atual));
      setNovoEm((atual) => (atual === novoInicio ? null : atual));
      carregar();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    }
  }

  if (erro && !nos) {
    return (
      <section className="aba-lore">
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar a lore: ${erro}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); carregar(); } }]}
        />
      </section>
    );
  }
  if (!nos) {
    return (
      <section className="aba-lore">
        <EstadoCarregando mensagem="Carregando lore..." />
      </section>
    );
  }

  const conteudoArvore =
    arvore.length === 0 ? (
      <Estado
        tipo="vazio"
        titulo=""
        tamanho="pequeno"
        icone={<IconePixel nome="lore" tamanho={48} />}
        mensagem="Nenhum nó de lore ainda. Crie a primeira pasta acima."
      />
    ) : (
      <ul className="lore-arvore">
        {arvore.map((no) => (
          <NoLoreItem
            key={no.id}
            no={no}
            nivel={0}
            todos={todos}
            pcs={pcs}
            liberacoes={liberacoes}
            imagens={imagens}
            email={email}
            eventos={eventos}
            edicao={edicao}
            novoEm={novoEm}
            onEditar={setEdicao}
            onNovo={setNovoEm}
            onExecutar={(acao) => void executar(acao)}
          />
        ))}
      </ul>
    );

  const conteudoTempo = (
    <>
      <LinhaDoTempo
        eventos={eventos}
        semData={semData}
        onData={(no) => setEdicao({ tipo: 'data', no })}
        onConteudo={(no) => setEdicao({ tipo: 'conteudo', no })}
        onExecutar={(acao) => void executar(acao)}
      />
      {edicao && arvorePorId.has(edicao.no.id) && (
        <PainelEdicaoNo
          no={arvorePorId.get(edicao.no.id)!}
          edicao={edicao}
          imagem={imagens.get(edicao.no.id)}
          todos={todos}
          pcs={pcs}
          liberacoes={liberacoes}
          eventos={eventos}
          email={email}
          aoCancelar={() => setEdicao(null)}
          onExecutar={(acao) => void executar(acao)}
        />
      )}
    </>
  );

  const abas: AbaUi[] = [
    { id: `${prefixo}-arvore`, rotulo: 'Árvore', conteudo: conteudoArvore },
    { id: `${prefixo}-tempo`, rotulo: 'Linha do tempo', conteudo: conteudoTempo },
  ];

  return (
    <section className="aba-lore">
      <h2 className="aba-lore__titulo">
        <IconePixel nome="lore" tamanho={24} />
        Lore
      </h2>
      {erro && (
        <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />
      )}
      <div className="aba-lore__acoes-raiz">
        <label className="campo aba-lore__busca">
          <span>Buscar na lore</span>
          <input
            type="search"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            placeholder="Título do nó..."
          />
        </label>
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          onClick={() => setNovoEm({ paiId: null, tipo: 'pasta' })}
        >
          Nova pasta
        </button>
      </div>
      {novoEm?.paiId === null && (
        <FormularioNo
          tipo={novoEm.tipo}
          aoCancelar={() => setNovoEm(null)}
          aoCriar={(titulo) =>
            executar(() =>
              criarNoLore({ tipo: novoEm.tipo, titulo, pai_id: null }),
            )
          }
        />
      )}
      {resultadosBusca.length > 0 && (
        <ul className="lore-busca">
          {resultadosBusca.map((no) => (
            <li key={no.id} className="lore-busca__item">
              {no.tipo === 'documento' ? (
                <button
                  type="button"
                  className="lore-busca__titulo"
                  onClick={() => setEdicao({ tipo: 'conteudo', no })}
                >
                  {no.titulo}
                </button>
              ) : (
                <span className="lore-busca__titulo">{no.titulo}</span>
              )}
              <span className="lore-busca__caminho">
                {caminhoDoNo(no, todos)} · {no.tipo === 'pasta' ? 'pasta' : 'doc'}
              </span>
            </li>
          ))}
        </ul>
      )}
      {busca.trim() !== '' && resultadosBusca.length === 0 && (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="lore" tamanho={48} />}
          mensagem="Nenhum nó encontrado."
        />
      )}
      <AbasSimples
        abas={abas}
        ativa={`${prefixo}-${visao}`}
        onMudar={(id) => setVisao(id.endsWith('-tempo') ? 'tempo' : 'arvore')}
        variante="pills"
        tamanho="pequeno"
      />
    </section>
  );
}

function NoLoreItem({
  no,
  nivel,
  todos,
  pcs,
  liberacoes,
  imagens,
  email,
  eventos,
  edicao,
  novoEm,
  onEditar,
  onNovo,
  onExecutar,
}: {
  no: NoLoreArvore;
  nivel: number;
  todos: NoLore[];
  pcs: FichaPcResumo[];
  liberacoes: LiberacaoLore[];
  imagens: Map<string, ImagemNo>;
  email: string;
  eventos: NoLore[];
  edicao: Edicao | null;
  novoEm: { paiId: string | null; tipo: 'pasta' | 'documento' } | null;
  onEditar: (edicao: Edicao | null) => void;
  onNovo: (novo: { paiId: string | null; tipo: 'pasta' | 'documento' } | null) => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [aberto, setAberto] = useState(true);
  const data = textoDataNo(no);
  const imagem = imagens.get(no.id);
  const emEdicao = edicao && 'no' in edicao && edicao.no.id === no.id ? edicao : null;
  const liberadoPara = liberacoes.filter((l) => l.no_id === no.id).length;

  return (
    <li className="lore-no">
      <div className="lore-no__linha">
        {no.tipo === 'pasta' ? (
          <button
            type="button"
            className="lore-no__expandir"
            aria-expanded={aberto}
            aria-label={aberto ? `Recolher ${no.titulo}` : `Expandir ${no.titulo}`}
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? '▾' : '▸'}
          </button>
        ) : (
          <span className="lore-no__recuo" aria-hidden="true" />
        )}
        {no.tipo === 'pasta' && imagem?.urlMiniatura && (
          <img
            className="lore-no__icone"
            src={imagem.urlMiniatura}
            alt={`Ícone de ${no.titulo}`}
            width={32}
            height={32}
          />
        )}
        <button
          type="button"
          className="lore-no__titulo"
          onClick={() =>
            no.tipo === 'documento' ? onEditar({ tipo: 'conteudo', no }) : undefined
          }
        >
          {no.titulo}{' '}
          <span className="lore-no__tipo">{no.tipo === 'pasta' ? 'pasta' : 'doc'}</span>
        </button>
        {data && <span className="lore-no__data">{data}</span>}
        {liberadoPara > 0 && (
          <span className="lore-no__liberado">{liberadoPara} ficha(s)</span>
        )}
        <span className="lore-no__acoes">
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => onEditar({ tipo: 'renomear', no })}
          >
            Renomear
          </button>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => onEditar({ tipo: 'data', no })}
          >
            Data
          </button>
          {no.tipo === 'pasta' && (
            <>
              <button
                type="button"
                className="botao--secundario botao--pequeno"
                onClick={() => onNovo({ paiId: no.id, tipo: 'documento' })}
              >
                Documento
              </button>
              <button
                type="button"
                className="botao--secundario botao--pequeno"
                onClick={() => onNovo({ paiId: no.id, tipo: 'pasta' })}
              >
                Pasta
              </button>
            </>
          )}
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => onEditar({ tipo: 'mover', no })}
          >
            Mover
          </button>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => onEditar({ tipo: 'imagem', no })}
          >
            {no.tipo === 'pasta' ? 'Ícone' : 'Capa'}
          </button>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => onEditar({ tipo: 'liberar', no })}
          >
            Liberar
          </button>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => onEditar({ tipo: 'apagar', no })}
          >
            Apagar
          </button>
        </span>
      </div>

      {emEdicao && (
        <PainelEdicaoNo
          no={no}
          edicao={emEdicao}
          imagem={imagem}
          todos={todos}
          pcs={pcs}
          liberacoes={liberacoes}
          eventos={eventos}
          email={email}
          aoCancelar={() => onEditar(null)}
          onExecutar={onExecutar}
        />
      )}

      {novoEm?.paiId === no.id && (
        <FormularioNo
          tipo={novoEm.tipo}
          nivel={nivel + 1}
          aoCancelar={() => onNovo(null)}
          aoCriar={(titulo) =>
            onExecutar(() =>
              criarNoLore({ tipo: novoEm.tipo, titulo, pai_id: no.id }),
            )
          }
        />
      )}

      {no.tipo === 'pasta' && aberto && no.filhos.length > 0 && (
        <FilhosDaPasta
          filhos={no.filhos}
          nivel={nivel + 1}
          todos={todos}
          pcs={pcs}
          liberacoes={liberacoes}
          imagens={imagens}
          email={email}
          eventos={eventos}
          edicao={edicao}
          novoEm={novoEm}
          onEditar={onEditar}
          onNovo={onNovo}
          onExecutar={onExecutar}
        />
      )}
    </li>
  );
}

// Filhos de uma pasta paginados de 20 em 20 (F6.11), mantendo a ordem da
// árvore — pastas e documentos misturados, como foram criados.
function FilhosDaPasta({
  filhos,
  nivel,
  todos,
  pcs,
  liberacoes,
  imagens,
  email,
  eventos,
  edicao,
  novoEm,
  onEditar,
  onNovo,
  onExecutar,
}: {
  filhos: NoLoreArvore[];
  nivel: number;
  todos: NoLore[];
  pcs: FichaPcResumo[];
  liberacoes: LiberacaoLore[];
  imagens: Map<string, ImagemNo>;
  email: string;
  eventos: NoLore[];
  edicao: Edicao | null;
  novoEm: { paiId: string | null; tipo: 'pasta' | 'documento' } | null;
  onEditar: (edicao: Edicao | null) => void;
  onNovo: (novo: { paiId: string | null; tipo: 'pasta' | 'documento' } | null) => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [pagina, setPagina] = useState(1);
  const resultado = obterPagina(filhos, pagina);
  return (
    <>
      <ul className="lore-arvore lore-arvore--filhos">
        {resultado.itens.map((filho) => (
          <NoLoreItem
            key={filho.id}
            no={filho}
            nivel={nivel}
            todos={todos}
            pcs={pcs}
            liberacoes={liberacoes}
            imagens={imagens}
            email={email}
            eventos={eventos}
            edicao={edicao}
            novoEm={novoEm}
            onEditar={onEditar}
            onNovo={onNovo}
            onExecutar={onExecutar}
          />
        ))}
      </ul>
      <Paginacao
        pagina={resultado.pagina}
        totalPaginas={resultado.totalPaginas}
        aoMudar={setPagina}
      />
    </>
  );
}

// ---------- formulários e painéis de edição ----------

function FormularioNo({
  tipo,
  nivel = 0,
  aoCancelar,
  aoCriar,
}: {
  tipo: 'pasta' | 'documento';
  nivel?: number;
  aoCancelar: () => void;
  aoCriar: (titulo: string) => void;
}) {
  const [titulo, setTitulo] = useState('');
  return (
    <form
      className="lore-form"
      style={{ marginLeft: nivel * 16 }}
      onSubmit={(evento) => {
        evento.preventDefault();
        if (titulo.trim()) aoCriar(titulo.trim());
      }}
    >
      <label className="campo">
        <span>{tipo === 'pasta' ? 'Nome da pasta' : 'Título do documento'}</span>
        <input
          type="text"
          required
          autoFocus
          value={titulo}
          onChange={(evento) => setTitulo(evento.target.value)}
        />
      </label>
      <button type="submit" className="botao--primario botao--pequeno" disabled={!titulo.trim()}>
        Criar
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </form>
  );
}

// Painel de edição de um nó — renderizado dentro da árvore e também na
// visão da linha do tempo (que não monta a árvore).
function PainelEdicaoNo({
  no,
  edicao,
  imagem,
  todos,
  pcs,
  liberacoes,
  eventos,
  email,
  aoCancelar,
  onExecutar,
}: {
  no: NoLoreArvore;
  edicao: Edicao;
  imagem?: ImagemNo;
  todos: NoLore[];
  pcs: FichaPcResumo[];
  liberacoes: LiberacaoLore[];
  eventos: NoLore[];
  email: string;
  aoCancelar: () => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  if (edicao.tipo === 'renomear') {
    return (
      <EdicaoSimples
        rotulo="Novo nome"
        inicial={no.titulo}
        aoCancelar={aoCancelar}
        aoSalvar={(titulo) => onExecutar(() => atualizarNoLore(no.id, { titulo }))}
      />
    );
  }
  if (edicao.tipo === 'data') {
    return <EdicaoData no={no} eventos={eventos} aoCancelar={aoCancelar} onExecutar={onExecutar} />;
  }
  if (edicao.tipo === 'mover') {
    return <EdicaoMover no={no} todos={todos} aoCancelar={aoCancelar} onExecutar={onExecutar} />;
  }
  if (edicao.tipo === 'apagar' && no.tipo === 'documento') {
    return (
      <ApagarSimples
        descricao={`Apagar o documento "${no.titulo}"?`}
        aoCancelar={aoCancelar}
        aoConfirmar={() => onExecutar(() => removerNoLore(no.id))}
      />
    );
  }
  if (edicao.tipo === 'liberar') {
    return (
      <PainelLiberacao
        no={no}
        pcs={pcs}
        liberacoes={liberacoes}
        aoCancelar={aoCancelar}
        onExecutar={onExecutar}
      />
    );
  }
  if (edicao.tipo === 'apagar' && no.tipo === 'pasta') {
    return <ApagarPasta no={no} todos={todos} aoCancelar={aoCancelar} onExecutar={onExecutar} />;
  }
  if (edicao.tipo === 'imagem') {
    return (
      <EdicaoImagem
        no={no}
        temImagem={Boolean(imagem)}
        papel="mestre"
        email={email}
        aoCancelar={aoCancelar}
        aoMudar={() => onExecutar(async () => undefined)}
      />
    );
  }
  if (edicao.tipo === 'conteudo' && no.tipo === 'documento') {
    return (
      <EdicaoDocumento
        // Reabre com o conteúdo novo se a árvore recarregar enquanto o
        // painel está montado (o estado inicial não acompanha props).
        key={`${no.conteudo_md}|${no.ano_mundo}|${no.texto_data}`}
        no={no}
        imagem={imagem}
        papel="mestre"
        email={email}
        aoCancelar={aoCancelar}
        onExecutar={onExecutar}
      />
    );
  }
  return null;
}

function EdicaoSimples({
  rotulo,
  inicial,
  aoCancelar,
  aoSalvar,
}: {
  rotulo: string;
  inicial: string;
  aoCancelar: () => void;
  aoSalvar: (valor: string) => void;
}) {
  const [valor, setValor] = useState(inicial);
  return (
    <form
      className="lore-form"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (valor.trim()) aoSalvar(valor.trim());
      }}
    >
      <label className="campo">
        <span>{rotulo}</span>
        <input type="text" required value={valor} onChange={(e) => setValor(e.target.value)} />
      </label>
      <button type="submit" className="botao--primario botao--pequeno" disabled={!valor.trim()}>
        Salvar
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </form>
  );
}

function EdicaoData({
  no,
  eventos,
  aoCancelar,
  onExecutar,
}: {
  no: NoLore;
  eventos: NoLore[];
  aoCancelar: () => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [ano, setAno] = useState(no.ano_mundo?.toString() ?? '');
  const [texto, setTexto] = useState(no.texto_data ?? '');
  const [posicao, setPosicao] = useState('manter');
  const anoNum = ano.trim() === '' ? null : Number.parseInt(ano, 10);
  const doAno =
    no.tipo === 'documento' && anoNum !== null
      ? eventos.filter((e) => e.ano_mundo === anoNum && e.id !== no.id)
      : [];

  return (
    <form
      className="lore-form"
      onSubmit={(evento) => {
        evento.preventDefault();
        onExecutar(async () => {
          await atualizarNoLore(no.id, {
            ano_mundo: anoNum,
            // O check exige posição nula quando não há ano.
            posicao_ano: anoNum === null ? null : no.posicao_ano,
            texto_data: texto.trim() === '' ? null : texto.trim(),
          });
          // Posição "antes de"/"depois de" dentro do ano (spec 7.10).
          if (no.tipo === 'documento' && posicao !== 'manter' && anoNum !== null) {
            const lista = [...doAno, { ...no, ano_mundo: anoNum }];
            let referenciaId: string | null = null;
            let lado: 'antes' | 'depois' = 'depois';
            if (posicao === 'inicio') {
              lado = 'antes';
            } else if (posicao !== 'fim') {
              const [ladoEscolhido, id] = posicao.split(':');
              referenciaId = id;
              lado = ladoEscolhido as 'antes' | 'depois';
            }
            const atualizacoes = calcularPosicionamento(no.id, referenciaId, lado, lista);
            if (atualizacoes.length > 0) await aplicarPosicionamento(atualizacoes);
          }
        });
      }}
    >
      <label className="campo">
        <span>Ano do mundo (vazio remove)</span>
        <input
          type="number"
          step="1"
          value={ano}
          onChange={(evento) => setAno(evento.target.value)}
        />
      </label>
      <label className="campo">
        <span>Texto da data</span>
        <input
          type="text"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
      </label>
      {no.tipo === 'documento' && anoNum !== null && doAno.length > 0 && (
        <label className="campo">
          <span>Posição no ano</span>
          <select value={posicao} onChange={(evento) => setPosicao(evento.target.value)}>
            <option value="manter">Manter posição atual</option>
            <option value="inicio">Início do ano</option>
            {doAno.map((outro) => (
              <optgroup key={outro.id} label={outro.titulo}>
                <option value={`antes:${outro.id}`}>Antes de {outro.titulo}</option>
                <option value={`depois:${outro.id}`}>Depois de {outro.titulo}</option>
              </optgroup>
            ))}
            <option value="fim">Fim do ano</option>
          </select>
        </label>
      )}
      <button type="submit" className="botao--primario botao--pequeno">Salvar</button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </form>
  );
}

function EdicaoMover({
  no,
  todos,
  aoCancelar,
  onExecutar,
}: {
  no: NoLore;
  todos: NoLore[];
  aoCancelar: () => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const excluidos =
    no.tipo === 'pasta' ? nosDaSubarvoreLore(no, todos) : new Set<string>();
  const destinos = pastasDestino(todos, excluidos).filter((p) => p.id !== no.pai_id);
  const [destino, setDestino] = useState(no.pai_id ?? '');
  return (
    <form
      className="lore-form"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (destino === '') return;
        onExecutar(() => atualizarNoLore(no.id, { pai_id: destino }));
      }}
    >
      <label className="campo">
        <span>Mover para a pasta</span>
        <select value={destino} onChange={(evento) => setDestino(evento.target.value)} required>
          <option value="">Escolher pasta...</option>
          {destinos.map((pasta) => (
            <option key={pasta.id} value={pasta.id}>
              {caminhoDoNo(pasta, todos)}
            </option>
          ))}
        </select>
      </label>
      {no.tipo === 'pasta' && (
        <button
          type="button"
          className="botao--secundario botao--pequeno"
          onClick={() => onExecutar(() => atualizarNoLore(no.id, { pai_id: null }))}
        >
          Mover para a raiz
        </button>
      )}
      <button type="submit" className="botao--primario botao--pequeno" disabled={destino === ''}>
        Mover
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </form>
  );
}

function ApagarSimples({
  descricao,
  aoCancelar,
  aoConfirmar,
}: {
  descricao: string;
  aoCancelar: () => void;
  aoConfirmar: () => void;
}) {
  return (
    <div className="lore-form">
      <p>{descricao}</p>
      <button type="button" className="botao--primario botao--pequeno" onClick={aoConfirmar}>
        Confirmar exclusão
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </div>
  );
}

function ApagarPasta({
  no,
  todos,
  aoCancelar,
  onExecutar,
}: {
  no: NoLore;
  todos: NoLore[];
  aoCancelar: () => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const subarvore = nosDaSubarvoreLore(no, todos);
  const docs = todos.filter((n) => subarvore.has(n.id) && n.tipo === 'documento');
  const destinos = pastasDestino(todos, subarvore);
  const [modo, setModo] = useState<'destino' | 'tudo'>('destino');
  const [destino, setDestino] = useState('');
  const [confirmacao, setConfirmacao] = useState('');

  if (docs.length === 0) {
    return (
      <ApagarSimples
        descricao={`Apagar a pasta "${no.titulo}" e as subpastas? Não há documentos dentro.`}
        aoCancelar={aoCancelar}
        aoConfirmar={() => onExecutar(() => apagarPastaLore(no.id))}
      />
    );
  }

  const destinoValido = modo === 'destino' ? destino !== '' : confirmacao === no.titulo;

  return (
    <div className="lore-form lore-apagar">
      <p>
        A pasta &quot;{no.titulo}&quot; tem {docs.length === 1 ? '1 documento' : `${docs.length} documentos`}.
        Escolha a pasta de destino deles ou confirme a exclusão de tudo.
      </p>
      <label className="campo">
        <span>
          <input
            type="radio"
            name={`apagar-${no.id}`}
            checked={modo === 'destino'}
            onChange={() => setModo('destino')}
          />{' '}
          Mover documentos para outra pasta
        </span>
      </label>
      {modo === 'destino' && (
        <label className="campo">
          <span>Pasta de destino</span>
          <select value={destino} onChange={(evento) => setDestino(evento.target.value)}>
            <option value="">Escolher pasta...</option>
            {destinos.map((pasta) => (
              <option key={pasta.id} value={pasta.id}>
                {caminhoDoNo(pasta, todos)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="campo">
        <span>
          <input
            type="radio"
            name={`apagar-${no.id}`}
            checked={modo === 'tudo'}
            onChange={() => setModo('tudo')}
          />{' '}
          Apagar tudo (documentos incluídos)
        </span>
      </label>
      {modo === 'tudo' && (
        <label className="campo">
          <span>Digite &quot;{no.titulo}&quot; para confirmar</span>
          <input
            type="text"
            value={confirmacao}
            onChange={(evento) => setConfirmacao(evento.target.value)}
          />
        </label>
      )}
      <button
        type="button"
        className="botao--primario botao--pequeno"
        disabled={!destinoValido}
        onClick={() =>
          onExecutar(() => apagarPastaLore(no.id, modo === 'destino' ? destino : undefined))
        }
      >
        Confirmar
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </div>
  );
}

function EdicaoImagem({
  no,
  temImagem,
  papel,
  email,
  aoCancelar,
  aoMudar,
}: {
  no: NoLore;
  temImagem: boolean;
  papel: 'mestre';
  email: string;
  aoCancelar: () => void;
  aoMudar: () => void;
}) {
  return (
    <div className="lore-form">
      <ImagemNoEditor
        noId={no.id}
        tipo={no.tipo}
        temImagem={temImagem}
        papel={papel}
        email={email}
        aoMudar={aoMudar}
      />
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Fechar
      </button>
    </div>
  );
}

function EdicaoDocumento({
  no,
  imagem,
  papel,
  email,
  aoCancelar,
  onExecutar,
}: {
  no: NoLore;
  imagem?: ImagemNo;
  papel: 'mestre';
  email: string;
  aoCancelar: () => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [conteudo, setConteudo] = useState(no.conteudo_md);
  const [ano, setAno] = useState(no.ano_mundo?.toString() ?? '');
  const [textoData, setTextoData] = useState(no.texto_data ?? '');
  const [seletorImagem, setSeletorImagem] = useState(false);
  const [capaAmpliada, setCapaAmpliada] = useState(false);
  const [visualizando, setVisualizando] = useState(false);
  const comandoRef = useRef<ComandoLinkHandle>(null);
  const capaUrl = imagem?.urlCompleta ?? null;
  return (
    <form
      className="lore-form lore-documento"
      onSubmit={(evento) => {
        evento.preventDefault();
        onExecutar(async () => {
          await atualizarNoLore(no.id, {
            conteudo_md: conteudo,
            ano_mundo: ano.trim() === '' ? null : Number.parseInt(ano, 10),
            texto_data: textoData.trim() === '' ? null : textoData.trim(),
          });
          // A tabela links é derivada do texto (spec 7.8).
          await sincronizarLinks('no', no.id, conteudo);
        });
      }}
    >
      {capaUrl && (
        <button
          type="button"
          className="lore-documento__capa"
          onClick={() => setCapaAmpliada(true)}
          aria-label={`Ampliar capa de ${no.titulo}`}
        >
          <img src={capaUrl} alt={`Capa de ${no.titulo}`} />
        </button>
      )}
      {capaAmpliada && capaUrl && (
        <div
          className="lore-capa-ampliada"
          role="dialog"
          aria-modal="true"
          aria-label={`Capa de ${no.titulo}`}
          onClick={() => setCapaAmpliada(false)}
        >
          <img src={capaUrl} alt={`Capa de ${no.titulo}`} />
        </div>
      )}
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
        <div className="editor-md__visualizacao" aria-label="Visualização do documento">
          <MarkdownTexto>{conteudo}</MarkdownTexto>
        </div>
      ) : (
        <>
          <label className="campo">
            <span>Conteúdo (markdown — digite / para linkar)</span>
            <ComandoLink
              ref={comandoRef}
              rows={10}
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
          papel={papel}
          onFechar={() => setSeletorImagem(false)}
          onSelecionar={(imagemSel) => {
            comandoRef.current?.inserirMarkdown(`![${imagemSel.nome}](midia:${imagemSel.id})`);
            setSeletorImagem(false);
          }}
        />
      )}
      <label className="campo">
        <span>Ano do mundo</span>
        <input
          type="number"
          step="1"
          value={ano}
          onChange={(evento) => setAno(evento.target.value)}
        />
      </label>
      <label className="campo">
        <span>Texto da data</span>
        <input
          type="text"
          value={textoData}
          onChange={(evento) => setTextoData(evento.target.value)}
        />
      </label>
      <button type="submit" className="botao--primario botao--pequeno">Salvar</button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Fechar
      </button>
      <ReferenciadoPor noId={no.id} />
    </form>
  );
}

// ---------- liberação por ficha (spec 7.4, F6.3) ----------

function PainelLiberacao({
  no,
  pcs,
  liberacoes,
  aoCancelar,
  onExecutar,
}: {
  no: NoLoreArvore;
  pcs: FichaPcResumo[];
  liberacoes: LiberacaoLore[];
  aoCancelar: () => void;
  onExecutar: (acao: () => Promise<unknown>) => void;
}) {
  const [pcId, setPcId] = useState('');
  const [modo, setModo] = useState<'tudo' | 'selecionar'>('tudo');
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());

  const atuais = liberacoes.filter((l) => l.no_id === no.id);
  const nomePc = (id: string) => pcs.find((p) => p.id === id)?.nome ?? id;
  const ehPasta = no.tipo === 'pasta';
  const podeConfirmar =
    pcId !== '' && (no.tipo === 'documento' || modo === 'tudo' || marcados.size > 0);

  function alternarMarcado(id: string) {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  return (
    <div className="lore-form lore-liberacao">
      <p className="lore-liberacao__titulo">
        <IconePixel nome="cadeado-aberto" tamanho={20} />
        <span>
          Liberar <strong>{no.titulo}</strong> para uma ficha de PC.
          {ehPasta && ' Liberação recursiva cobre tudo que estiver dentro, inclusive o que for criado depois.'}
        </span>
      </p>

      {atuais.length > 0 && (
        <div className="lore-liberacao__atuais">
          <span>Liberações atuais deste nó:</span>
          <ul>
            {atuais.map((l) => (
              <li key={l.personagem_id}>
                {nomePc(l.personagem_id)} — {l.modo === 'recursivo' ? 'tudo' : 'só este nó'}
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  onClick={() => onExecutar(() => revogarLiberacao(no.id, l.personagem_id))}
                >
                  Revogar
                </button>
              </li>
            ))}
          </ul>
          <small className="texto-suave">
            Revogar remove só a liberação deste nó; se um ancestral tiver liberação recursiva,
            o nó continua visível por ela.
          </small>
        </div>
      )}

      <label className="campo">
        <span>Ficha de PC</span>
        <select value={pcId} onChange={(evento) => setPcId(evento.target.value)}>
          <option value="">Escolher ficha...</option>
          {pcs.map((pc) => (
            <option key={pc.id} value={pc.id}>
              {pc.nome}
              {pc.ativo ? '' : ' (arquivada)'}
            </option>
          ))}
        </select>
      </label>

      {ehPasta && (
        <>
          <label className="campo">
            <span>
              <input
                type="radio"
                name={`liberar-modo-${no.id}`}
                checked={modo === 'tudo'}
                onChange={() => setModo('tudo')}
              />{' '}
              Liberar tudo (pasta e todo o conteúdo, inclusive o criado depois)
            </span>
          </label>
          <label className="campo">
            <span>
              <input
                type="radio"
                name={`liberar-modo-${no.id}`}
                checked={modo === 'selecionar'}
                onChange={() => setModo('selecionar')}
              />{' '}
              Selecionar (só os nós marcados, sem os filhos deles)
            </span>
          </label>
          {modo === 'selecionar' && (
            <div className="lore-liberacao__selecao">
              {no.filhos.map((filho) => (
                <ChecklistNo
                  key={filho.id}
                  no={filho}
                  marcados={marcados}
                  aoAlternar={alternarMarcado}
                />
              ))}
              {no.filhos.length === 0 && (
                <p className="texto-suave">Esta pasta não tem conteúdo para selecionar.</p>
              )}
            </div>
          )}
        </>
      )}

      <button
        type="button"
        className="botao--primario botao--pequeno"
        disabled={!podeConfirmar}
        onClick={() => {
          if (no.tipo === 'documento') {
            onExecutar(() => liberarNos([no.id], pcId, 'so_no'));
          } else if (modo === 'tudo') {
            onExecutar(() => liberarNos([no.id], pcId, 'recursivo'));
          } else {
            onExecutar(() => liberarNos([...marcados], pcId, 'so_no'));
          }
        }}
      >
        Liberar
      </button>
      <button type="button" className="botao--secundario botao--pequeno" onClick={aoCancelar}>
        Cancelar
      </button>
    </div>
  );
}

function ChecklistNo({
  no,
  marcados,
  aoAlternar,
}: {
  no: NoLoreArvore;
  marcados: ReadonlySet<string>;
  aoAlternar: (id: string) => void;
}) {
  return (
    <div className="lore-check">
      <label>
        <input
          type="checkbox"
          checked={marcados.has(no.id)}
          onChange={() => aoAlternar(no.id)}
        />{' '}
        {no.titulo} <span className="lore-no__tipo">{no.tipo === 'pasta' ? 'pasta' : 'doc'}</span>
      </label>
      {no.filhos.map((filho) => (
        <div key={filho.id} className="lore-check__filho">
          <ChecklistNo no={filho} marcados={marcados} aoAlternar={aoAlternar} />
        </div>
      ))}
    </div>
  );
}
