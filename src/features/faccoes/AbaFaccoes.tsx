import { useCallback, useEffect, useMemo, useState } from 'react';
import { LISTA_INICIAL, ListaPaginada } from '../../shared/ListaPaginada';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import type { Papel } from '../auth/papel';
import { SeletorImagens } from '../imagens/SeletorImagens';
import { EmblemaFaccao } from './EmblemaFaccao';
import { FaccaoAberta } from './FaccaoAberta';
import { FormularioFaccao, type RascunhoFaccao } from './FormularioFaccao';
import { MembroAberto } from './MembroAberto';
import {
  apagarFaccao,
  buscarDadosFaccoes,
  buscarIcones,
  contagemDaFaccao,
  COR_INICIAL,
  estiloDaCor,
  faccaoDescoberta,
  ligarAFaccao,
  mensagemErro,
  montarConteudos,
  montarFaccoes,
  mudarSegredo,
  salvarFaccao,
  tirarDaFaccao,
  type DadosFaccoes,
  type FaccaoComMembros,
  type IconeFaccao,
  type MembroFaccao,
} from './faccoes';
import '../fichas/Personagens.css';
import './Faccoes.css';

// Aba Facções (F20.1; spec 7.11), do modelo aprovado design/modelos/faccoes.html. O mestre
// cria e liga; o jogador recebe do banco só o que já descobriu.
export function AbaFaccoes({ papel, email }: { papel: Papel; email: string }) {
  const mestre = papel === 'mestre';
  const [dados, setDados] = useState<DadosFaccoes | null>(null);
  const [icones, setIcones] = useState<ReadonlyMap<string, IconeFaccao>>(new Map());
  const [erro, setErro] = useState<string | null>(null);
  // Ficam aqui para continuar iguais ao abrir algo e voltar (F17.8).
  const [lista, setLista] = useState(LISTA_INICIAL);
  const [listaMembros, setListaMembros] = useState(LISTA_INICIAL);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [membro, setMembro] = useState<MembroFaccao | null>(null);
  const [rascunho, setRascunho] = useState<RascunhoFaccao | null>(null);
  const [escolhendoIcone, setEscolhendoIcone] = useState(false);
  const [apagando, setApagando] = useState<FaccaoComMembros | null>(null);

  const carregar = useCallback(async () => {
    const novos = await buscarDadosFaccoes(papel);
    setDados(novos);
    // Sem os ícones a aba continua útil: vale o estandarte.
    setIcones(await buscarIcones(novos.faccoes).catch(() => new Map()));
  }, [papel]);

  const recarregar = useCallback(() => {
    setErro(null);
    carregar().catch((falha: unknown) => setErro(mensagemErro(falha)));
  }, [carregar]);

  useEffect(recarregar, [recarregar]);

  const conteudos = useMemo(() => (dados ? montarConteudos(dados) : []), [dados]);
  const faccoes = useMemo(() => (dados ? montarFaccoes(dados, conteudos) : []), [dados, conteudos]);
  const aberta = faccoes.find((f) => f.id === abertaId);
  const iconeDe = (faccao: FaccaoComMembros) => (faccao.midia_id ? icones.get(faccao.midia_id) : undefined);

  function abrir(id: string) {
    setListaMembros(LISTA_INICIAL);
    setAbertaId(id);
  }

  async function segredo(alvo: MembroFaccao, secreta: boolean) {
    const marcar = (valor: boolean) =>
      setDados(
        (atual) =>
          atual && {
            ...atual,
            ligacoes: atual.ligacoes.map((l) => (l.id === alvo.ligacaoId ? { ...l, secreta: valor } : l)),
          },
      );
    // A chave responde na hora e volta atrás se o banco recusar.
    marcar(secreta);
    try {
      await mudarSegredo(alvo.ligacaoId, secreta);
    } catch (falha: unknown) {
      marcar(!secreta);
      throw falha;
    }
  }

  if (escolhendoIcone && rascunho) {
    return (
      <SeletorImagens
        email={email}
        papel={papel}
        onFechar={() => setEscolhendoIcone(false)}
        onSelecionar={(imagem) => {
          setRascunho({
            ...rascunho,
            midiaId: imagem.id,
            icone: { url: imagem.url, pixel: imagem.tipo === 'pixel_art' },
          });
          setEscolhendoIcone(false);
        }}
      />
    );
  }

  if (aberta && membro) {
    return (
      <section className="faccoes">
        <MembroAberto
          key={membro.id}
          membro={membro}
          rotuloVoltar={`Voltar para ${aberta.nome}`}
          papel={papel}
          email={email}
          onVoltar={() => {
            setMembro(null);
            // O nome, a liberação ou as facções podem ter mudado na ficha.
            recarregar();
          }}
        />
      </section>
    );
  }

  let conteudo;
  if (!dados) {
    conteudo = erro ? (
      <Estado
        tipo="erro"
        titulo=""
        tamanho="pequeno"
        mensagem={`Não foi possível carregar as facções: ${erro}`}
        acoes={[{ rotulo: 'Tentar de novo', onClick: recarregar }]}
      />
    ) : (
      <EstadoCarregando mensagem="Carregando facções..." />
    );
  } else if (aberta) {
    conteudo = (
      <FaccaoAberta
        key={aberta.id}
        faccao={aberta}
        icone={iconeDe(aberta)}
        lista={listaMembros}
        onMudarLista={setListaMembros}
        onVoltar={() => setAbertaId(null)}
        onAbrir={setMembro}
        mestre={
          mestre
            ? {
                conteudos,
                onEditar: () =>
                  setRascunho({
                    id: aberta.id,
                    nome: aberta.nome,
                    cor: aberta.cor,
                    descricao: aberta.descricao,
                    midiaId: aberta.midia_id,
                    icone: iconeDe(aberta),
                  }),
                onApagar: () => setApagando(aberta),
                onAdicionar: async (escolhido) => {
                  await ligarAFaccao(aberta.id, escolhido);
                  await carregar();
                },
                onSegredo: segredo,
                onTirar: async (alvo) => {
                  await tirarDaFaccao(alvo.ligacaoId);
                  await carregar();
                },
              }
            : undefined
        }
      />
    );
  } else {
    conteudo = (
      <>
        <div className="faccoes__topo">
          <h2 className="faccoes__titulo">
            <IconePixel nome="faccoes" tamanho={24} />
            Facções
          </h2>
          {mestre && (
            <button
              type="button"
              className="botao--primario"
              onClick={() => setRascunho({ id: null, nome: '', cor: COR_INICIAL, descricao: '', midiaId: null })}
            >
              Nova facção
            </button>
          )}
        </div>
        <div className="moldura-joias">
          <ListaPaginada
            itens={faccoes}
            chave={(f) => f.id}
            estado={lista}
            onMudar={setLista}
            nome={{ um: 'facção', varios: 'facções' }}
            mensagemVazia={mestre ? 'Nenhuma facção criada.' : 'Nenhuma facção descoberta ainda.'}
            renderizarItem={(faccao) => (
              <button
                type="button"
                className="ficha-item ficha-item--com-icone ficha-item--linha faccao-linha"
                style={estiloDaCor(faccao.cor)}
                onClick={() => abrir(faccao.id)}
              >
                <EmblemaFaccao cor={faccao.cor} icone={iconeDe(faccao)} />
                <span className="ficha-item__texto">
                  <strong>{faccao.nome}</strong>
                  <span>{contagemDaFaccao(faccao.membros)}</span>
                  {mestre && (
                    <span>{faccaoDescoberta(faccao.membros) ? 'Os jogadores já veem' : 'Nenhum jogador vê ainda'}</span>
                  )}
                </span>
                <span className="ficha-item__seta" aria-hidden="true" />
              </button>
            )}
          />
        </div>
      </>
    );
  }

  return (
    <section className="faccoes">
      {dados && erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
      {conteudo}
      {rascunho && (
        <FormularioFaccao
          rascunho={rascunho}
          onMudar={setRascunho}
          onEscolherIcone={() => setEscolhendoIcone(true)}
          onSalvar={async () => {
            const id = await salvarFaccao(rascunho.id, {
              nome: rascunho.nome.trim(),
              cor: rascunho.cor,
              descricao: rascunho.descricao.trim(),
              midia_id: rascunho.midiaId,
            });
            await carregar();
            if (!rascunho.id) abrir(id);
          }}
          onFechar={() => setRascunho(null)}
        />
      )}
      <DialogoConfirmacao
        aberto={apagando !== null}
        titulo={`Apagar a facção "${apagando?.nome}"?`}
        rotuloConfirmar="Apagar"
        rotuloOcupado="Apagando..."
        onConfirmar={async () => {
          if (!apagando) return;
          await apagarFaccao(apagando.id);
          setAbertaId(null);
          await carregar();
        }}
        onFechar={() => setApagando(null)}
      >
        <p>
          Os documentos e os personagens continuam no app. Só a facção e as ligações com ela são apagadas. Não tem
          volta.
        </p>
      </DialogoConfirmacao>
    </section>
  );
}
