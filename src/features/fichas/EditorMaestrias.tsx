import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CampoMarkdown } from '../texto/CampoMarkdown';
import { CODIGOS_ATRIBUTO, type CodigoAtributo } from './atributos';
import { ArrastavelLivre, colisaoPelaBorda } from './Arrastavel';
import { CartaoMaestria, TopoEdicao } from './CartaoHabilidade';
import { moverItem } from './ordenacaoLista';
import {
  apagarMaestria,
  atualizarMaestria,
  buscarMaestrias,
  criarMaestria,
  RARIDADES,
  ROTULO_RARIDADE,
  ROTULO_TIPO_MAESTRIA,
  salvarOrdemMaestrias,
  textoProximoNivelMaestria,
  TIPOS_MAESTRIA,
  type CamposMaestria,
  type MaestriaFicha,
} from './maestriasPericias';
import { MAESTRIAS_POR_ATRIBUTO_MAX, NIVEL_MAESTRIA_MAX } from './regras/tabelas';
import { chaveRascunhos } from './rascunhosHabilidades';
import { TextoAntigo } from './TextoAntigo';
import { useEdicaoHabilidades } from './useEdicaoHabilidades';

type Props = {
  personagemId: string;
  tipoPersonagem: 'PC' | 'NPC';
  onMudou: () => void;
  readOnly?: boolean;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
};

type Rascunho = {
  nome: string;
  tipo: 'aprendizado' | 'reset';
  raridade: 'comum' | 'rara' | 'epica' | 'lendaria';
  nivel: string;
  atributo: CodigoAtributo;
  pontos: string;
  acoesExtras: string;
  efeitoMd: string;
  visivel: boolean;
};

function paraRascunho(m: MaestriaFicha): Rascunho {
  return {
    nome: m.nome,
    tipo: m.tipo === 'reset' ? 'reset' : 'aprendizado',
    raridade: m.raridade as Rascunho['raridade'],
    nivel: String(m.nivel),
    atributo: m.atributo as CodigoAtributo,
    pontos: String(m.pontos),
    acoesExtras: String(m.acoes_extras),
    efeitoMd: m.efeito_md,
    visivel: m.visivel_ao_jogador,
  };
}

const RASCUNHO_PADRAO: Rascunho = {
  nome: 'Nova maestria',
  tipo: 'aprendizado',
  raridade: 'comum',
  nivel: '1',
  atributo: 'FOR',
  pontos: '0',
  acoesExtras: '0',
  efeitoMd: '',
  visivel: false,
};

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

function textoProximoNivel(r: Rascunho): string {
  const nivel = Number.parseInt(r.nivel, 10);
  const pontos = Number.parseInt(r.pontos, 10);
  if (!Number.isFinite(nivel) || !Number.isFinite(pontos)) return '';
  return textoProximoNivelMaestria({ tipo: r.tipo, nivel, pontos });
}

function LinhaMaestria({
  rascunho,
  tipoPersonagem,
  salvando,
  erro,
  topo,
  onDescartar,
  onAlterar,
  onSalvar,
  onApagar,
}: {
  rascunho: Rascunho;
  tipoPersonagem: 'PC' | 'NPC';
  salvando: boolean;
  erro: string | null;
  /** A alça e o Fechar. */
  topo: ReactNode;
  onDescartar?: () => void;
  onAlterar: (mudanca: Partial<Rascunho>) => void;
  onSalvar: () => void;
  onApagar: () => void;
}) {
  return (
    <form
      className="maestria-card"
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        onSalvar();
      }}
    >
      {topo}
      <div className="maestria-card__grade">
        <label className="campo">
          <span>Nome</span>
          <input data-foco="nome" value={rascunho.nome} onChange={(e) => onAlterar({ nome: e.target.value })} required />
        </label>
        <label className="campo">
          <span>Tipo</span>
          <select value={rascunho.tipo} onChange={(e) => onAlterar({ tipo: e.target.value as Rascunho['tipo'] })}>
            {TIPOS_MAESTRIA.map((t) => (
              <option key={t} value={t}>{ROTULO_TIPO_MAESTRIA[t]}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Raridade</span>
          <select
            value={rascunho.raridade}
            onChange={(e) => onAlterar({ raridade: e.target.value as Rascunho['raridade'] })}
          >
            {RARIDADES.map((r) => (
              <option key={r} value={r}>{ROTULO_RARIDADE[r]}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Nível</span>
          <select value={rascunho.nivel} onChange={(e) => onAlterar({ nivel: e.target.value })}>
            {Array.from({ length: NIVEL_MAESTRIA_MAX }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Atributo</span>
          <select value={rascunho.atributo} onChange={(e) => onAlterar({ atributo: e.target.value as CodigoAtributo })}>
            {CODIGOS_ATRIBUTO.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Pontos</span>
          <input
            type="text"
            inputMode="numeric"
            value={rascunho.pontos}
            disabled={rascunho.tipo === 'reset'}
            onChange={(e) => onAlterar({ pontos: e.target.value })}
          />
        </label>
        <label className="campo">
          <span>Ações extras</span>
          <input
            type="text"
            inputMode="numeric"
            value={rascunho.acoesExtras}
            onChange={(e) => onAlterar({ acoesExtras: e.target.value })}
          />
        </label>
        {tipoPersonagem === 'NPC' && (
          <label className="campo campo--checkbox">
            <input
              type="checkbox"
              checked={rascunho.visivel}
              onChange={(e) => onAlterar({ visivel: e.target.checked })}
            />
            <span>Visível ao jogador</span>
          </label>
        )}
      </div>
      <CampoMarkdown
        valor={rascunho.efeitoMd}
        rotulo="Efeito"
        nome={`Efeito de ${rascunho.nome}`}
        dica="Aceita markdown e links, sem imagens."
      >
        {(campo) => (
          <textarea
            {...campo}
            value={rascunho.efeitoMd}
            rows={4}
            onChange={(e) => onAlterar({ efeitoMd: e.target.value })}
          />
        )}
      </CampoMarkdown>
      <p className="texto-suave">{textoProximoNivel(rascunho)}</p>
      {erro && <p role="alert">{erro}</p>}
      <div className="entrada-card__acoes">
        {onDescartar && (
          <button
            className="botao--secundario botao--pequeno edicao-habilidade__descartar"
            type="button"
            disabled={salvando}
            onClick={onDescartar}
          >
            Descartar mudanças
          </button>
        )}
        <button className="botao--perigo botao--pequeno" type="button" disabled={salvando} onClick={onApagar}>
          Apagar maestria
        </button>
        <button className="botao--primario botao--pequeno" type="submit" disabled={salvando}>
          Salvar maestria
        </button>
      </div>
    </form>
  );
}

export function EditorMaestrias({ personagemId, tipoPersonagem, onMudou, readOnly = false, mostrarTitulo = true }: Props) {
  const [maestrias, setMaestrias] = useState<MaestriaFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  // O erro de uma linha aberta aparece no formulário dela.
  const [erroDe, setErroDe] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const edicao = useEdicaoHabilidades<Rascunho>(chaveRascunhos('maestrias', personagemId), !readOnly);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const sensores = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    let ativo = true;
    setMaestrias(null);
    setErro(null);
    buscarMaestrias(personagemId)
      .then((dados) => {
        if (!ativo) return;
        setMaestrias(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, tentativa]);

  // Devolve se a gravação deu certo, mesmo que a releitura falhe.
  async function executar(acao: () => Promise<void>, id: string | null = null): Promise<boolean> {
    if (readOnly) return false;
    setErro(null);
    setErroDe(id);
    setAviso('');
    let gravou = false;
    try {
      await acao();
      gravou = true;
      const dados = await buscarMaestrias(personagemId);
      setMaestrias(dados);
      onMudou();
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    }
    return gravou;
  }

  function alterar(maestria: MaestriaFicha, mudanca: Partial<Rascunho>) {
    if (readOnly) return;
    edicao.alterar(maestria.id, paraRascunho(maestria), mudanca);
  }

  async function salvar(maestria: MaestriaFicha) {
    if (readOnly) return;
    const r = edicao.rascunho(maestria.id, paraRascunho(maestria));
    setErroDe(maestria.id);
    const nome = r.nome.trim();
    if (nome === '') {
      setErro('O nome da maestria é obrigatório.');
      return;
    }
    const nivel = Number.parseInt(r.nivel, 10);
    const pontos = r.tipo === 'reset' ? 0 : Number.parseInt(r.pontos.trim(), 10);
    const acoes = Number.parseInt(r.acoesExtras.trim(), 10);
    if (!Number.isInteger(nivel) || nivel < 1 || nivel > NIVEL_MAESTRIA_MAX) {
      setErro('Nível deve ser inteiro de 1 a 5.');
      return;
    }
    if (!Number.isInteger(pontos) || pontos < 0) {
      setErro('Pontos deve ser um inteiro maior ou igual a zero.');
      return;
    }
    if (!Number.isInteger(acoes) || acoes < 0 || acoes > 5) {
      setErro('Ações extras deve ser inteiro de 0 a 5.');
      return;
    }
    const campos: CamposMaestria = {
      nome,
      tipo: r.tipo,
      raridade: r.raridade,
      nivel,
      atributo: r.atributo,
      pontos,
      acoes_extras: acoes,
      efeito_md: r.efeitoMd,
      visivel_ao_jogador: r.visivel,
    };
    setSalvandoId(maestria.id);
    const salvou = await executar(() => atualizarMaestria(maestria.id, campos), maestria.id);
    setSalvandoId(null);
    if (!salvou) return;
    edicao.gravou(maestria.id, r);
    edicao.fechar(maestria.id);
    setAviso('Maestria salva.');
  }

  async function adicionar() {
    if (readOnly) return;
    setSalvandoId('nova');
    let nova: MaestriaFicha | null = null;
    await executar(async () => {
      nova = await criarMaestria(personagemId, {
        nome: RASCUNHO_PADRAO.nome,
        tipo: RASCUNHO_PADRAO.tipo,
        raridade: RASCUNHO_PADRAO.raridade,
        nivel: 1,
        atributo: RASCUNHO_PADRAO.atributo,
        pontos: 0,
        acoes_extras: 0,
        efeito_md: '',
        visivel_ao_jogador: false,
      });
    });
    setSalvandoId(null);
    const criada = nova as MaestriaFicha | null;
    if (criada) edicao.abrirNova(criada.id);
  }

  async function apagar(maestria: MaestriaFicha) {
    if (readOnly) return;
    if (!window.confirm(`Apagar a maestria ${maestria.nome}?`)) return;
    setSalvandoId(maestria.id);
    if (await executar(() => apagarMaestria(maestria.id), maestria.id)) edicao.descartar(maestria.id);
    setSalvandoId(null);
  }

  async function reordenar(evento: DragEndEvent) {
    if (readOnly) return;
    if (!evento.over || !maestrias) return;
    const novas = moverItem(maestrias, String(evento.active.id), String(evento.over.id));
    if (novas === maestrias) return;
    setMaestrias(novas);
    await executar(() => salvarOrdemMaestrias(novas.map((m) => m.id)));
  }

  const contagem = maestrias
    ? Object.entries(
        maestrias.reduce<Record<string, number>>((acc, m) => {
          acc[m.atributo] = (acc[m.atributo] ?? 0) + 1;
          return acc;
        }, {}),
      ).filter(([, total]) => total >= MAESTRIAS_POR_ATRIBUTO_MAX)
    : [];

  function linha(maestria: MaestriaFicha, alca: ReactNode) {
    return (
      <LinhaMaestria
        rascunho={edicao.rascunho(maestria.id, paraRascunho(maestria))}
        tipoPersonagem={tipoPersonagem}
        salvando={salvandoId === maestria.id}
        erro={erroDe === maestria.id ? erro : null}
        topo={<TopoEdicao alca={alca} nome={maestria.nome} onFechar={() => edicao.fechar(maestria.id)} />}
        onDescartar={edicao.temMudanca(maestria.id) ? () => edicao.descartar(maestria.id) : undefined}
        onAlterar={(mudanca) => alterar(maestria, mudanca)}
        onSalvar={() => void salvar(maestria)}
        onApagar={() => void apagar(maestria)}
      />
    );
  }

  const erroNaLinha = erroDe !== null && edicao.aberto(erroDe);
  const editando = maestrias?.some((m) => edicao.aberto(m.id)) ?? false;

  return (
    <section className="editor-maestrias">
      {mostrarTitulo && <h2>Maestrias</h2>}
      {editando && (
        <p className="texto-suave">Arraste para mudar a ordem. Máximo de {MAESTRIAS_POR_ATRIBUTO_MAX} maestrias por atributo.</p>
      )}
      <p className="visually-hidden" role="status">{aviso}</p>
      {erro && !erroNaLinha && (
        <div className="mensagem-erro" role="alert">
          <p>{erro}</p>
          <button className="botao--pequeno" type="button" onClick={() => setTentativa((v) => v + 1)}>
            Tentar novamente
          </button>
        </div>
      )}
      {contagem.map(([atributo, total]) => (
        <p key={atributo} className="mensagem-erro" role="alert">
          {atributo} já tem {total} maestrias (máximo {MAESTRIAS_POR_ATRIBUTO_MAX}).
        </p>
      ))}
      {maestrias === null && !erro && <p className="texto-suave">Carregando maestrias...</p>}
      {maestrias !== null && maestrias.length === 0 && (
        <p className="estado-vazio">Nenhuma maestria cadastrada.</p>
      )}
      {maestrias !== null && maestrias.length > 0 && (
        <DndContext
          sensors={sensores}
          collisionDetection={colisaoPelaBorda}
          onDragEnd={(evento) => void reordenar(evento)}
        >
          <SortableContext items={maestrias.map((m) => m.id)} strategy={verticalListSortingStrategy}>
            <div ref={edicao.lista} className="cartoes-habilidade">
              {maestrias.map((maestria) => (
                <ArrastavelLivre key={maestria.id} id={maestria.id} rotulo={`maestria ${maestria.nome}`}>
                  {(alca) => (edicao.aberto(maestria.id) && !readOnly ? linha(maestria, alca) : (
                    <CartaoMaestria
                      maestria={maestria}
                      naoSalva={edicao.temMudanca(maestria.id)}
                      onEditar={readOnly ? undefined : () => edicao.abrir(maestria.id)}
                    />
                  ))}
                </ArrastavelLivre>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
      {!readOnly && (
        <button type="button" className="botao--primario" disabled={salvandoId !== null} onClick={() => void adicionar()}>
          {salvandoId === 'nova' ? 'Adicionando...' : 'Adicionar maestria'}
        </button>
      )}
      <TextoAntigo personagemId={personagemId} tipo="maestrias" />
    </section>
  );
}
