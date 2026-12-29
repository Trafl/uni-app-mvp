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
import { CartaoPericia, TopoEdicao } from './CartaoHabilidade';
import { moverItem } from './ordenacaoLista';
import {
  apagarPericia,
  atualizarPericia,
  buscarPericias,
  criarPericia,
  salvarOrdemPericias,
  type CamposPericia,
  type PericiaFicha,
} from './maestriasPericias';
import { NIVEL_MAESTRIA_MAX } from './regras/tabelas';
import { chaveRascunhos } from './rascunhosHabilidades';
import { TextoAntigo } from './TextoAntigo';
import { useEdicaoHabilidades } from './useEdicaoHabilidades';

type Props = {
  personagemId: string;
  tipoPersonagem: 'PC' | 'NPC';
  readOnly?: boolean;
  /** Falso dentro de um painel da grade, que já mostra o título. */
  mostrarTitulo?: boolean;
};

type Rascunho = {
  nome: string;
  nivel: string;
  atributo: string;
  custo: string;
  efeitoMd: string;
  visivel: boolean;
};

function paraRascunho(p: PericiaFicha): Rascunho {
  return {
    nome: p.nome,
    nivel: p.nivel === null ? '' : String(p.nivel),
    atributo: p.atributo ?? '',
    custo: p.custo,
    efeitoMd: p.efeito_md,
    visivel: p.visivel_ao_jogador,
  };
}

const RASCUNHO_PADRAO: CamposPericia = {
  nome: 'Nova perícia',
  nivel: null,
  atributo: null,
  efeito_md: '',
  custo: '',
  visivel_ao_jogador: false,
};

function mensagemErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

function LinhaPericia({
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
      className="pericia-card"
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
          <span>Nível (opcional)</span>
          <select value={rascunho.nivel} onChange={(e) => onAlterar({ nivel: e.target.value })}>
            <option value="">—</option>
            {Array.from({ length: NIVEL_MAESTRIA_MAX }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Atributo (opcional)</span>
          <select value={rascunho.atributo} onChange={(e) => onAlterar({ atributo: e.target.value })}>
            <option value="">—</option>
            {CODIGOS_ATRIBUTO.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Custo</span>
          <input value={rascunho.custo} onChange={(e) => onAlterar({ custo: e.target.value })} />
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
          Apagar perícia
        </button>
        <button className="botao--primario botao--pequeno" type="submit" disabled={salvando}>
          Salvar perícia
        </button>
      </div>
    </form>
  );
}

export function EditorPericias({ personagemId, tipoPersonagem, readOnly = false, mostrarTitulo = true }: Props) {
  const [pericias, setPericias] = useState<PericiaFicha[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  // O erro de uma linha aberta aparece no formulário dela.
  const [erroDe, setErroDe] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const edicao = useEdicaoHabilidades<Rascunho>(chaveRascunhos('pericias', personagemId), !readOnly);
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const sensores = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    let ativo = true;
    setPericias(null);
    setErro(null);
    buscarPericias(personagemId)
      .then((dados) => {
        if (!ativo) return;
        setPericias(dados);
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
      const dados = await buscarPericias(personagemId);
      setPericias(dados);
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    }
    return gravou;
  }

  function alterar(pericia: PericiaFicha, mudanca: Partial<Rascunho>) {
    if (readOnly) return;
    edicao.alterar(pericia.id, paraRascunho(pericia), mudanca);
  }

  async function salvar(pericia: PericiaFicha) {
    if (readOnly) return;
    const r = edicao.rascunho(pericia.id, paraRascunho(pericia));
    setErroDe(pericia.id);
    const nome = r.nome.trim();
    if (nome === '') {
      setErro('O nome da perícia é obrigatório.');
      return;
    }
    let nivel: number | null = null;
    if (r.nivel !== '') {
      nivel = Number.parseInt(r.nivel, 10);
      if (!Number.isInteger(nivel) || nivel < 1 || nivel > NIVEL_MAESTRIA_MAX) {
        setErro('Nível deve ser inteiro de 1 a 5 ou vazio.');
        return;
      }
    }
    const campos: CamposPericia = {
      nome,
      nivel,
      atributo: r.atributo === '' ? null : (r.atributo as CodigoAtributo),
      efeito_md: r.efeitoMd,
      custo: r.custo,
      visivel_ao_jogador: r.visivel,
    };
    setSalvandoId(pericia.id);
    const salvou = await executar(() => atualizarPericia(pericia.id, campos), pericia.id);
    setSalvandoId(null);
    if (!salvou) return;
    edicao.gravou(pericia.id, r);
    edicao.fechar(pericia.id);
    setAviso('Perícia salva.');
  }

  async function adicionar() {
    if (readOnly) return;
    setSalvandoId('nova');
    let nova: PericiaFicha | null = null;
    await executar(async () => {
      nova = await criarPericia(personagemId, RASCUNHO_PADRAO);
    });
    setSalvandoId(null);
    const criada = nova as PericiaFicha | null;
    if (criada) edicao.abrirNova(criada.id);
  }

  async function apagar(pericia: PericiaFicha) {
    if (readOnly) return;
    if (!window.confirm(`Apagar a perícia ${pericia.nome}?`)) return;
    setSalvandoId(pericia.id);
    if (await executar(() => apagarPericia(pericia.id), pericia.id)) edicao.descartar(pericia.id);
    setSalvandoId(null);
  }

  async function reordenar(evento: DragEndEvent) {
    if (readOnly) return;
    if (!evento.over || !pericias) return;
    const novas = moverItem(pericias, String(evento.active.id), String(evento.over.id));
    if (novas === pericias) return;
    setPericias(novas);
    await executar(() => salvarOrdemPericias(novas.map((p) => p.id)));
  }

  function linha(pericia: PericiaFicha, alca: ReactNode) {
    return (
      <LinhaPericia
        rascunho={edicao.rascunho(pericia.id, paraRascunho(pericia))}
        tipoPersonagem={tipoPersonagem}
        salvando={salvandoId === pericia.id}
        erro={erroDe === pericia.id ? erro : null}
        topo={<TopoEdicao alca={alca} nome={pericia.nome} onFechar={() => edicao.fechar(pericia.id)} />}
        onDescartar={edicao.temMudanca(pericia.id) ? () => edicao.descartar(pericia.id) : undefined}
        onAlterar={(mudanca) => alterar(pericia, mudanca)}
        onSalvar={() => void salvar(pericia)}
        onApagar={() => void apagar(pericia)}
      />
    );
  }

  const erroNaLinha = erroDe !== null && edicao.aberto(erroDe);
  const editando = pericias?.some((p) => edicao.aberto(p.id)) ?? false;

  return (
    <section className="editor-pericias">
      {mostrarTitulo && <h2>Perícias</h2>}
      {editando && (
        <p className="texto-suave">Arraste para mudar a ordem.</p>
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
      {pericias === null && !erro && <p className="texto-suave">Carregando perícias...</p>}
      {pericias !== null && pericias.length === 0 && (
        <p className="estado-vazio">Nenhuma perícia cadastrada.</p>
      )}
      {pericias !== null && pericias.length > 0 && (
        <DndContext
          sensors={sensores}
          collisionDetection={colisaoPelaBorda}
          onDragEnd={(evento) => void reordenar(evento)}
        >
          <SortableContext items={pericias.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <div ref={edicao.lista} className="cartoes-habilidade">
              {pericias.map((pericia) => (
                <ArrastavelLivre key={pericia.id} id={pericia.id} rotulo={`perícia ${pericia.nome}`}>
                  {(alca) => (edicao.aberto(pericia.id) && !readOnly ? linha(pericia, alca) : (
                    <CartaoPericia
                      pericia={pericia}
                      naoSalva={edicao.temMudanca(pericia.id)}
                      onEditar={readOnly ? undefined : () => edicao.abrir(pericia.id)}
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
          {salvandoId === 'nova' ? 'Adicionando...' : 'Adicionar perícia'}
        </button>
      )}
      <TextoAntigo personagemId={personagemId} tipo="pericias" />
    </section>
  );
}
