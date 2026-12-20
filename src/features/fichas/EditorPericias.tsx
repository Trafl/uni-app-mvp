import { useEffect, useState, type FormEvent } from 'react';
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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { MarkdownTexto } from '../texto/MarkdownTexto';
import { CODIGOS_ATRIBUTO, type CodigoAtributo } from './atributos';
import { Arrastavel } from './Arrastavel';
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
import { TextoAntigo } from './TextoAntigo';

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
  onAlterar,
  onSalvar,
  onApagar,
}: {
  rascunho: Rascunho;
  tipoPersonagem: 'PC' | 'NPC';
  salvando: boolean;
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
      <div className="maestria-card__grade">
        <label className="campo">
          <span>Nome</span>
          <input value={rascunho.nome} onChange={(e) => onAlterar({ nome: e.target.value })} required />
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
      <label className="campo">
        <span>Efeito (markdown, com links — sem imagens)</span>
        <textarea
          value={rascunho.efeitoMd}
          rows={4}
          onChange={(e) => onAlterar({ efeitoMd: e.target.value })}
        />
      </label>
      {rascunho.efeitoMd.trim() !== '' && (
        <div className="editor-texto__previa">
          <span className="sobretitulo">Prévia</span>
          <MarkdownTexto>{rascunho.efeitoMd}</MarkdownTexto>
        </div>
      )}
      <div className="entrada-card__acoes">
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
  const [rascunhos, setRascunhos] = useState<Record<string, Rascunho>>({});
  const [erro, setErro] = useState<string | null>(null);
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
        setRascunhos(Object.fromEntries(dados.map((p) => [p.id, paraRascunho(p)])));
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, tentativa]);

  async function executar(acao: () => Promise<void>) {
    if (readOnly) return;
    setErro(null);
    try {
      await acao();
      const dados = await buscarPericias(personagemId);
      setPericias(dados);
      setRascunhos((atuais) => {
        const novos: Record<string, Rascunho> = {};
        for (const p of dados) novos[p.id] = atuais[p.id] ?? paraRascunho(p);
        return novos;
      });
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    }
  }

  function alterar(id: string, mudanca: Partial<Rascunho>) {
    if (readOnly) return;
    setRascunhos((atuais) => ({ ...atuais, [id]: { ...atuais[id], ...mudanca } }));
  }

  async function salvar(pericia: PericiaFicha) {
    if (readOnly) return;
    const r = rascunhos[pericia.id];
    if (!r) return;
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
    await executar(() => atualizarPericia(pericia.id, campos));
    setSalvandoId(null);
  }

  async function adicionar() {
    if (readOnly) return;
    setSalvandoId('nova');
    await executar(async () => {
      await criarPericia(personagemId, RASCUNHO_PADRAO);
    });
    setSalvandoId(null);
  }

  async function apagar(pericia: PericiaFicha) {
    if (readOnly) return;
    if (!window.confirm(`Apagar a perícia ${pericia.nome}?`)) return;
    setSalvandoId(pericia.id);
    await executar(() => apagarPericia(pericia.id));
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

  return (
    <section className="editor-pericias">
      {mostrarTitulo && <h2>Perícias</h2>}
      <p className="texto-suave">Arraste para mudar a ordem.</p>
      {erro && (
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
          collisionDetection={closestCenter}
          onDragEnd={(evento) => void reordenar(evento)}
        >
          <SortableContext items={pericias.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <div className="lista-entradas">
              {pericias.map((pericia) => {
                const rascunho = rascunhos[pericia.id] ?? paraRascunho(pericia);
                return (
                  <Arrastavel key={pericia.id} id={pericia.id} rotulo={`perícia ${pericia.nome}`}>
                    <LinhaPericia
                      rascunho={rascunho}
                      tipoPersonagem={tipoPersonagem}
                      salvando={salvandoId === pericia.id}
                      onAlterar={(mudanca) => alterar(pericia.id, mudanca)}
                      onSalvar={() => void salvar(pericia)}
                      onApagar={() => void apagar(pericia)}
                    />
                  </Arrastavel>
                );
              })}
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
