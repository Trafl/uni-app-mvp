import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ImagemFichaOuPadrao } from './ImagemFichaOuPadrao';
import { FichaPcLiberada } from './FichaPcLiberada';
import { CorAmeacaChip } from './CorAmeaca';
import { SeloMorto } from './SeloMorto';
import { listarIdsMeusPcs } from './pcAtivo';
import { enviarAviso, fraseAvisoAfinidade } from './avisos';
import { ListaPaginada, LISTA_INICIAL } from '../../shared/ListaPaginada';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { SeletorPersonagem } from '../../ui/SeletorPersonagem';
import './Relacoes.css';
import type { Papel } from '../auth/papel';
import { listarLiberacoesParaMim } from './liberacaoPc';
import {
  adicionarRelacao,
  atualizarRelacao,
  buscarRelacoesFicha,
  listarAlvosRelacao,
  removerRelacao,
  type AlvoRelacao,
  type RelacaoFicha,
} from './relacoes';

type Props = {
  personagemId: string;
  podeEditar: boolean;
  email: string;
  nomePersonagem: string;
  papel: Papel;
  referenciaAmeacaId?: string;
};

// Afinidade de 1 a 10 em corações pixel: cheios na cor da vida, vazios só
// com contorno. Leitor de tela ouve "Afinidade N de 10".
function Coracoes({ afinidade }: { afinidade: number }) {
  const cheios = Math.max(0, Math.min(10, afinidade));
  const rotulo = `Afinidade ${cheios} de 10`;
  return (
    <span className="aba-relacoes__afinidade" role="img" aria-label={rotulo} title={rotulo}>
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className={`aba-relacoes__coracao aba-relacoes__coracao--${i < cheios ? 'cheio' : 'vazio'}`}
        >
          <IconePixel nome="vida" familia="vida" tamanho={14} />
        </span>
      ))}
    </span>
  );
}

function afinidadeValida(texto: string): number | null {
  const numero = Number.parseInt(texto.trim(), 10);
  return Number.isInteger(numero) && numero >= 1 && numero <= 10 ? numero : null;
}

function LinhaRelacao({
  relacao,
  podeEditar,
  podeAbrirFicha,
  mostrarAmeaca,
  referenciaAmeacaId,
  personagemId,
  nomeDono,
  avisarAfinidade,
  onAbrirFicha,
  onMudou,
}: {
  relacao: RelacaoFicha;
  podeEditar: boolean;
  podeAbrirFicha: boolean;
  mostrarAmeaca: boolean;
  referenciaAmeacaId?: string;
  personagemId: string;
  nomeDono: string;
  avisarAfinidade: boolean;
  onAbrirFicha: () => void;
  onMudou: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [afinidade, setAfinidade] = useState(String(relacao.afinidade));
  const [nota, setNota] = useState(relacao.notaCurta ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const novaAfinidade = afinidadeValida(afinidade);
    if (novaAfinidade === null) {
      setErro('Afinidade deve ser um número de 1 a 10.');
      return;
    }
    setErro(null);
    setSalvando(true);
    try {
      await atualizarRelacao(relacao.id, { afinidade: novaAfinidade, notaCurta: nota });
      setEditando(false);
      onMudou();
      // Aviso da spec 5.4: só quando o jogador altera a afinidade da própria
      // ficha; o mestre não gera aviso das próprias edições.
      const diferenca = novaAfinidade - relacao.afinidade;
      if (avisarAfinidade && diferenca !== 0) {
        void enviarAviso(
          `afinidade:${personagemId}`,
          fraseAvisoAfinidade(nomeDono, relacao.alvoNome, diferenca),
        ).catch(() => {});
      }
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  async function remover() {
    setSalvando(true);
    try {
      await removerRelacao(relacao.id);
      onMudou();
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  const morto = relacao.alvoTipo === 'PC' && !relacao.alvoAtivo;
  const icone = <ImagemFichaOuPadrao personagemId={relacao.alvoId} papel="icone" />;

  return (
    <div className="aba-relacoes__item">
      <div className="aba-relacoes__linha">
        {morto ? <span className="imagem-morto">{icone}</span> : icone}
        <strong>{relacao.alvoNome}</strong>
        <span className="texto-suave">{relacao.alvoTipo === 'NPC' ? 'NPC' : 'PC'}</span>
        {morto && <SeloMorto />}
        <Coracoes afinidade={relacao.afinidade} />
        {/* As caveiras do brasão se confundiriam com a caveira de morto (F17.1). */}
        {mostrarAmeaca && !morto && <CorAmeacaChip alvoId={relacao.alvoId} referenciaId={referenciaAmeacaId} />}
        {podeAbrirFicha && (
          <button type="button" className="botao--secundario botao--pequeno" onClick={onAbrirFicha}>
            Ver ficha
          </button>
        )}
        {podeEditar && !editando && (
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => {
              setAfinidade(String(relacao.afinidade));
              setNota(relacao.notaCurta ?? '');
              setErro(null);
              setEditando(true);
            }}
          >
            Editar
          </button>
        )}
      </div>
      {!editando && relacao.notaCurta && <p className="aba-relacoes__nota">{relacao.notaCurta}</p>}
      {editando && (
        <div className="relacao-edicao">
          <label className="campo">
            <span>Afinidade (1 a 10)</span>
            <input
              type="text"
              inputMode="numeric"
              value={afinidade}
              onChange={(evento) => setAfinidade(evento.target.value)}
            />
          </label>
          <label className="campo">
            <span>Nota curta</span>
            <input
              type="text"
              value={nota}
              onChange={(evento) => setNota(evento.target.value)}
            />
          </label>
          <div className="relacao-edicao__botoes">
            <button type="button" className="botao--primario botao--pequeno" disabled={salvando} onClick={() => void salvar()}>
              Salvar
            </button>
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              disabled={salvando}
              onClick={() => void remover()}
            >
              Remover
            </button>
            <button
              type="button"
              className="botao--secundario botao--pequeno"
              disabled={salvando}
              onClick={() => setEditando(false)}
            >
              Cancelar
            </button>
          </div>
          {erro && <p role="alert">{erro}</p>}
        </div>
      )}
    </div>
  );
}

export function AbaRelacoesFicha({
  personagemId,
  podeEditar,
  email,
  nomePersonagem,
  papel,
  referenciaAmeacaId,
}: Props) {
  const [relacoes, setRelacoes] = useState<RelacaoFicha[] | null>(null);
  const [alvos, setAlvos] = useState<AlvoRelacao[]>([]);
  const [pcsLiberados, setPcsLiberados] = useState<Set<string>>(new Set());
  // PCs do próprio jogador (um arquivado pode ser alvo): sem ameaça (F17.2).
  const [meusPcs, setMeusPcs] = useState<Set<string>>(new Set());
  const [fichaAberta, setFichaAberta] = useState<{ id: string; nome: string } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const [lista, setLista] = useState(LISTA_INICIAL);

  const recarregar = useCallback(() => setRecarga((valor) => valor + 1), []);

  useEffect(() => {
    let ativo = true;
    Promise.all([
      buscarRelacoesFicha(personagemId),
      listarAlvosRelacao(personagemId),
      listarLiberacoesParaMim(),
      papel === 'jogador' ? listarIdsMeusPcs(email) : new Set<string>(),
    ])
      .then(([listaRelacoes, listaAlvos, liberacoes, meus]) => {
        if (!ativo) return;
        setMeusPcs(meus);
        setRelacoes(listaRelacoes);
        setAlvos(listaAlvos);
        setPcsLiberados(
          new Set(
            liberacoes
              .filter((l) => l.jogadorEmail === email.toLowerCase() && l.partes.nome)
              .map((l) => l.personagemId),
          ),
        );
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : String(falha));
      });
    return () => {
      ativo = false;
    };
  }, [personagemId, recarga, email, papel]);

  const [alvoNovo, setAlvoNovo] = useState('');
  const [afinidadeNova, setAfinidadeNova] = useState('5');
  const [notaNova, setNotaNova] = useState('');
  const [erroNovo, setErroNovo] = useState<string | null>(null);
  const [adicionando, setAdicionando] = useState(false);

  const idsRelacionados = new Set((relacoes ?? []).map((relacao) => relacao.alvoId));
  const alvosDisponiveis = alvos.filter((alvo) => !idsRelacionados.has(alvo.id));

  async function handleAdicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const afinidade = afinidadeValida(afinidadeNova);
    if (!alvoNovo || afinidade === null) {
      setErroNovo('Escolha um personagem da lista e uma afinidade de 1 a 10.');
      return;
    }
    setErroNovo(null);
    setAdicionando(true);
    try {
      await adicionarRelacao(personagemId, alvoNovo, afinidade, notaNova);
      setAlvoNovo('');
      setAfinidadeNova('5');
      setNotaNova('');
      recarregar();
    } catch (falha: unknown) {
      setErroNovo(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setAdicionando(false);
    }
  }

  if (erro) {
    return (
      <section className="aba-relacoes">
        <Estado
          tipo="erro"
          titulo=""
          tamanho="pequeno"
          mensagem={`Não foi possível carregar as relações: ${erro}`}
          acoes={[{ rotulo: 'Tentar de novo', onClick: () => { setErro(null); recarregar(); } }]}
        />
      </section>
    );
  }
  if (!relacoes) {
    return (
      <section className="aba-relacoes">
        <EstadoCarregando mensagem="Carregando relações..." />
      </section>
    );
  }

  if (fichaAberta) {
    return (
      <FichaPcLiberada
        personagem={fichaAberta}
        emailVisitante={email}
        onVoltar={() => setFichaAberta(null)}
      />
    );
  }

  return (
    <section className="aba-relacoes">
      <h2 className="aba-relacoes__titulo">
        <IconePixel nome="vida" familia="vida" tamanho={24} />
        Relações
      </h2>
      {relacoes.length === 0 && (
        <Estado
          tipo="vazio"
          titulo=""
          tamanho="pequeno"
          icone={<IconePixel nome="vida" familia="vida" tamanho={48} />}
          mensagem={podeEditar ? 'Nenhuma relação. Adicione uma abaixo.' : 'Nenhuma relação.'}
        />
      )}
      {relacoes.length > 0 && (
        <ListaPaginada
          itens={relacoes.map((relacao) => ({ ...relacao, nome: relacao.alvoNome }))}
          chave={(relacao) => relacao.id}
          estado={lista}
          onMudar={setLista}
          nome={{ um: 'relação', varios: 'relações' }}
          // Numa ficha com poucas relações, o campo só ocuparia espaço.
          buscaAcimaDe={8}
          renderizarItem={(relacao) => (
            <LinhaRelacao
              relacao={relacao}
              podeEditar={podeEditar}
              mostrarAmeaca={!meusPcs.has(relacao.alvoId)}
              referenciaAmeacaId={referenciaAmeacaId}
              personagemId={personagemId}
              nomeDono={nomePersonagem}
              avisarAfinidade={papel === 'jogador'}
              podeAbrirFicha={
                relacao.alvoTipo === 'PC' &&
                (pcsLiberados.has(relacao.alvoId) || relacao.alvoAtivo === false)
              }
              onAbrirFicha={() =>
                setFichaAberta({ id: relacao.alvoId, nome: relacao.alvoNome })
              }
              onMudou={recarregar}
            />
          )}
        />
      )}
      {podeEditar && (
        <form className="relacao-nova" onSubmit={(evento) => void handleAdicionar(evento)}>
          <SeletorPersonagem
            rotulo="Relacionar com"
            opcoes={alvosDisponiveis.map((alvo) => ({
              id: alvo.id,
              nome: alvo.nome,
              tipo: alvo.tipo,
              detalhe: alvo.tipo === 'PC' && !alvo.ativo ? 'morto' : undefined,
            }))}
            valor={alvoNovo}
            onMudar={setAlvoNovo}
            obrigatorio
          />
          <label className="campo">
            <span>Afinidade</span>
            <select value={afinidadeNova} onChange={(evento) => setAfinidadeNova(evento.target.value)}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Nota curta</span>
            <input type="text" value={notaNova} onChange={(evento) => setNotaNova(evento.target.value)} />
          </label>
          <button type="submit" className="botao--primario" disabled={adicionando || alvosDisponiveis.length === 0}>
            Adicionar relação
          </button>
          {erroNovo && <p role="alert">{erroNovo}</p>}
        </form>
      )}
    </section>
  );
}
