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
  apagarMaestria,
  atualizarMaestria,
  buscarMaestrias,
  criarMaestria,
  RARIDADES,
  ROTULO_RARIDADE,
  ROTULO_TIPO_MAESTRIA,
  salvarOrdemMaestrias,
  TIPOS_MAESTRIA,
  type CamposMaestria,
  type MaestriaFicha,
} from './maestriasPericias';
import { proximoNivel } from './regras/maestrias';
import { MAESTRIAS_POR_ATRIBUTO_MAX, NIVEL_MAESTRIA_MAX } from './regras/tabelas';
import { TextoAntigo } from './TextoAntigo';

type Props = {
  personagemId: string;
  tipoPersonagem: 'PC' | 'NPC';
  onMudou: () => void;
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
  const tipo = r.tipo;
  const nivel = Number.parseInt(r.nivel, 10);
  const pontos = Number.parseInt(r.pontos, 10);
  if (!Number.isFinite(nivel) || !Number.isFinite(pontos)) return '';
  const p = proximoNivel({ tipo, nivel, pontos });
  if (p.tipoReset) return 'Maestria de reset — sobe no próximo reset.';
  if (p.travada) {
    return `Nível máximo (${NIVEL_MAESTRIA_MAX}). Sobe quando o dado do atributo aumentar.`;
  }
  if (p.faltaParaProximo === 0) {
    return `Pontos suficientes para o nível ${p.proximoNivel}.`;
  }
  return `Próximo nível ${p.proximoNivel}: faltam ${p.faltaParaProximo} pontos (custo ${p.custoProximo}).`;
}

function LinhaMaestria({
  rascunho,
  tipoPersonagem,
  salvando,
  erro,
  onAlterar,
  onSalvar,
  onApagar,
}: {
  rascunho: Rascunho;
  tipoPersonagem: 'PC' | 'NPC';
  salvando: boolean;
  erro: string | null;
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
      <div className="maestria-card__grade">
        <label className="campo">
          <span>Nome</span>
          <input value={rascunho.nome} onChange={(e) => onAlterar({ nome: e.target.value })} required />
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
      <p className="texto-suave">{textoProximoNivel(rascunho)}</p>
      {erro && <p role="alert">{erro}</p>}
      <div className="entrada-card__acoes">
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

export function EditorMaestrias({ personagemId, tipoPersonagem, onMudou }: Props) {
  const [maestrias, setMaestrias] = useState<MaestriaFicha[] | null>(null);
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
    setMaestrias(null);
    setErro(null);
    buscarMaestrias(personagemId)
      .then((dados) => {
        if (!ativo) return;
        setMaestrias(dados);
        setRascunhos(Object.fromEntries(dados.map((m) => [m.id, paraRascunho(m)])));
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, tentativa]);

  async function executar(acao: () => Promise<void>) {
    setErro(null);
    try {
      await acao();
      const dados = await buscarMaestrias(personagemId);
      setMaestrias(dados);
      setRascunhos((atuais) => {
        const novos: Record<string, Rascunho> = {};
        for (const m of dados) novos[m.id] = atuais[m.id] ?? paraRascunho(m);
        return novos;
      });
      onMudou();
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    }
  }

  function alterar(id: string, mudanca: Partial<Rascunho>) {
    setRascunhos((atuais) => ({ ...atuais, [id]: { ...atuais[id], ...mudanca } }));
  }

  async function salvar(maestria: MaestriaFicha) {
    const r = rascunhos[maestria.id];
    if (!r) return;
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
    await executar(() => atualizarMaestria(maestria.id, campos));
    setSalvandoId(null);
  }

  async function adicionar() {
    setSalvandoId('nova');
    await executar(async () => {
      await criarMaestria(personagemId, {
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
  }

  async function apagar(maestria: MaestriaFicha) {
    if (!window.confirm(`Apagar a maestria ${maestria.nome}?`)) return;
    setSalvandoId(maestria.id);
    await executar(() => apagarMaestria(maestria.id));
    setSalvandoId(null);
  }

  async function reordenar(evento: DragEndEvent) {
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

  return (
    <section className="editor-maestrias">
      <h2>Maestrias</h2>
      <p className="texto-suave">Arraste para mudar a ordem. Máximo de {MAESTRIAS_POR_ATRIBUTO_MAX} maestrias por atributo.</p>
      {erro && (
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
          collisionDetection={closestCenter}
          onDragEnd={(evento) => void reordenar(evento)}
        >
          <SortableContext items={maestrias.map((m) => m.id)} strategy={verticalListSortingStrategy}>
            <div className="lista-entradas">
              {maestrias.map((maestria) => {
                const rascunho = rascunhos[maestria.id] ?? paraRascunho(maestria);
                return (
                  <Arrastavel key={maestria.id} id={maestria.id} rotulo={`maestria ${maestria.nome}`}>
                    <LinhaMaestria
                      rascunho={rascunho}
                      tipoPersonagem={tipoPersonagem}
                      salvando={salvandoId === maestria.id}
                      erro={null}
                      onAlterar={(mudanca) => alterar(maestria.id, mudanca)}
                      onSalvar={() => void salvar(maestria)}
                      onApagar={() => void apagar(maestria)}
                    />
                  </Arrastavel>
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <button type="button" className="botao--primario" disabled={salvandoId !== null} onClick={() => void adicionar()}>
        {salvandoId === 'nova' ? 'Adicionando...' : 'Adicionar maestria'}
      </button>
      <TextoAntigo personagemId={personagemId} tipo="maestrias" />
    </section>
  );
}
