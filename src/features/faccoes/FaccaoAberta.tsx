import { useEffect, useRef, useState } from 'react';
import { ListaPaginada, type EstadoLista, type FiltroLista } from '../../shared/ListaPaginada';
import { Chave } from '../../ui/Chave';
import { Estado } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { SeletorPersonagem } from '../../ui/SeletorPersonagem';
import { ImagemFichaOuPadrao } from '../fichas/ImagemFichaOuPadrao';
import { EmblemaFaccao } from './EmblemaFaccao';
import {
  contagemDaFaccao,
  estiloDaCor,
  mensagemErro,
  situacaoDoMembro,
  type ConteudoFaccao,
  type FaccaoComMembros,
  type IconeFaccao,
  type MembroFaccao,
} from './faccoes';

const FILTROS: FiltroLista<MembroFaccao>[] = [
  { id: 'tudo', rotulo: 'Tudo' },
  { id: 'assuntos', rotulo: 'Assuntos', aceita: (m) => m.tipo === 'documento' },
  { id: 'personagens', rotulo: 'Personagens', aceita: (m) => m.tipo === 'personagem' },
];
const TEXTOS_SELETOR = { nenhum: 'Nada encontrado.', lista: 'Documentos e personagens encontrados' };

/** O que só o mestre faz numa facção aberta. */
export type AcoesFaccao = {
  /** Tudo o que pode ser ligado. */
  conteudos: readonly ConteudoFaccao[];
  onEditar: () => void;
  onApagar: () => void;
  onAdicionar: (conteudo: ConteudoFaccao) => Promise<void>;
  onSegredo: (membro: MembroFaccao, secreta: boolean) => Promise<void>;
  onTirar: (membro: MembroFaccao) => Promise<void>;
};

type Props = {
  faccao: FaccaoComMembros;
  icone?: IconeFaccao;
  lista: EstadoLista;
  onMudarLista: (lista: EstadoLista) => void;
  onVoltar: () => void;
  onAbrir: (membro: MembroFaccao) => void;
  mestre?: AcoesFaccao;
};

export function FaccaoAberta({ faccao, icone, lista, onMudarLista, onVoltar, onAbrir, mestre }: Props) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => tituloRef.current?.focus(), []);

  async function agir(acao: () => Promise<void>) {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
    } catch (falha: unknown) {
      setErro(mensagemErro(falha));
    } finally {
      setOcupado(false);
    }
  }

  const ligados = new Set(faccao.membros.map((m) => m.id));
  const disponiveis = mestre?.conteudos.filter((c) => !ligados.has(c.id)) ?? [];

  return (
    <>
      <button type="button" className="botao--secundario faccoes__voltar" onClick={onVoltar}>
        Voltar para Facções
      </button>
      <header className="moldura-joias">
        <div className="faccao-aberta" style={estiloDaCor(faccao.cor)}>
          <EmblemaFaccao cor={faccao.cor} icone={icone} grande />
          <div>
            <h2 className="faccao-aberta__nome" ref={tituloRef} tabIndex={-1}>
              {faccao.nome}
            </h2>
            <p className="texto-suave faccao-aberta__contagem">{contagemDaFaccao(faccao.membros)}</p>
          </div>
          {faccao.descricao && <p className="faccao-aberta__texto">{faccao.descricao}</p>}
          {mestre && (
            <div className="faccao-aberta__acoes">
              <button type="button" className="botao--secundario botao--pequeno" onClick={mestre.onEditar}>
                Editar
              </button>
              <button type="button" className="botao--perigo botao--pequeno" onClick={mestre.onApagar}>
                Apagar
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="moldura-joias faccao-conteudo">
        {mestre && (
          <SeletorPersonagem
            rotulo="Adicionar documento ou personagem"
            textos={TEXTOS_SELETOR}
            desabilitado={ocupado}
            opcoes={disponiveis.map((c) => ({
              id: c.id,
              nome: c.nome,
              tipo: c.personagem?.tipo ?? 'Documento',
              detalhe: c.personagem ? undefined : c.detalhe || undefined,
            }))}
            valor=""
            onMudar={(id) => {
              const escolhido = disponiveis.find((c) => c.id === id);
              if (escolhido) void agir(() => mestre.onAdicionar(escolhido));
            }}
          />
        )}
        {erro && <Estado tipo="erro" titulo="" tamanho="pequeno" mensagem={erro} />}
        <ListaPaginada
          itens={faccao.membros}
          chave={(m) => m.ligacaoId}
          estado={lista}
          onMudar={onMudarLista}
          nome={{ um: 'resultado', varios: 'resultados' }}
          rotuloBusca="Buscar nesta facção"
          filtros={FILTROS}
          grupo={(m) => (m.tipo === 'documento' ? 'Assuntos' : 'Personagens')}
          mensagemVazia="Nada nesta facção ainda."
          renderizarItem={(membro) => (
            <LinhaMembro
              membro={membro}
              nomeFaccao={faccao.nome}
              onAbrir={() => onAbrir(membro)}
              ocupado={ocupado}
              onSegredo={mestre && ((secreta) => void agir(() => mestre.onSegredo(membro, secreta)))}
              onTirar={
                mestre &&
                (() =>
                  void agir(async () => {
                    await mestre.onTirar(membro);
                    // A linha sumiu com o botão: o foco não pode ir para o alto da página.
                    tituloRef.current?.focus();
                  }))
              }
            />
          )}
        />
      </div>
    </>
  );
}

function LinhaMembro({
  membro,
  nomeFaccao,
  ocupado,
  onAbrir,
  onSegredo,
  onTirar,
}: {
  membro: MembroFaccao;
  nomeFaccao: string;
  ocupado: boolean;
  onAbrir: () => void;
  onSegredo?: (secreta: boolean) => void;
  onTirar?: () => void;
}) {
  const linha = (
    <button type="button" className="ficha-item ficha-item--com-icone ficha-item--linha" onClick={onAbrir}>
      {membro.tipo === 'personagem' ? (
        <ImagemFichaOuPadrao personagemId={membro.id} papel="icone" />
      ) : (
        <span className="faccao-documento" aria-hidden="true">
          <IconePixel nome="lore" familia="lua" tamanho={24} />
        </span>
      )}
      <span className="ficha-item__texto">
        <strong>{membro.nome}</strong>
        {membro.detalhe && <span>{membro.detalhe}</span>}
        {onSegredo && <span>{situacaoDoMembro(membro)}</span>}
      </span>
      <span className="ficha-item__seta" aria-hidden="true" />
    </button>
  );
  if (!onSegredo || !onTirar) return linha;
  return (
    <div className="ficha-cartao">
      {linha}
      <div className="ficha-cartao__acoes faccao-membro__acoes">
        <Chave
          nome="Ligação secreta"
          ajuda="Nenhum jogador vê que é desta facção."
          ligada={membro.secreta}
          parada={ocupado}
          onMudar={onSegredo}
        />
        <button
          type="button"
          className="botao--secundario"
          aria-label={`Tirar ${membro.nome} de ${nomeFaccao}`}
          disabled={ocupado}
          onClick={onTirar}
        >
          Tirar
        </button>
      </div>
    </div>
  );
}
