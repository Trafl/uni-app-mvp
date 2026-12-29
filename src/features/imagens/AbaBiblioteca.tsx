import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { obterPagina } from '../../shared/paginacaoLista';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { Estado, EstadoCarregando } from '../../ui/Estado';
import { IconePixel } from '../../ui/IconePixel';
import { Secao } from '../../ui/Secao';
import type { Papel } from '../auth/papel';
import {
  apagarImagemBiblioteca,
  criarUrlImagemCompleta,
  criarUrlMiniatura,
  type FiltroTipoImagem,
} from './bibliotecaImagens';
import {
  avisoApagar,
  AVISOS_JOGADOR,
  BANCOS,
  buscarEspacoUsado,
  buscarImagensDaAba,
  filtrarImagensMestre,
  formatarTamanhoImagem,
  medirEspaco,
  ROTULO_TIPO,
  rotuloUso,
  textoUsos,
  type Banco,
  type FiltroUso,
  type ImagemMestre,
  type OrdemMestre,
} from './bibliotecaMestre';
import { enviarImagemValidada } from './enviarImagemValidada';
import { UploadImagem } from './UploadImagem';
import './AbaBiblioteca.css';

function mensagemErro(falha: unknown): string {
  if (falha instanceof Error) return falha.message;
  const mensagem = (falha as { message?: unknown } | null)?.message;
  return typeof mensagem === 'string' ? mensagem : String(falha);
}

// Quanto há de livre num dos bancos. `recarga` muda quando algo entra ou sai dele.
function Medidor({ banco, avisos, recarga }: { banco: Banco; avisos: Banco['avisos']; recarga: number }) {
  const [usado, setUsado] = useState<number | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setFalhou(false);
    buscarEspacoUsado(banco.funcao)
      .then((bytes) => {
        if (ativo) setUsado(bytes);
      })
      .catch(() => {
        if (ativo) setFalhou(true);
      });
    return () => {
      ativo = false;
    };
  }, [banco, recarga, tentativa]);

  const medido = usado === null ? null : medirEspaco(usado, banco);

  return (
    <div className="medidor" data-nivel={falhou ? undefined : medido?.nivel} role="group" aria-label={banco.nome}>
      <div className="medidor__topo">
        <h4 className="medidor__nome">{banco.nome}</h4>
        {!falhou && medido && <span className="medidor__livre">{medido.livre}</span>}
      </div>
      {falhou ? (
        <>
          <p role="alert">Não foi possível ler o espaço agora.</p>
          <button
            type="button"
            className="botao--secundario botao--pequeno"
            onClick={() => setTentativa((valor) => valor + 1)}
          >
            Tentar de novo
          </button>
        </>
      ) : medido ? (
        <>
          <div
            className="medidor__barra"
            role="progressbar"
            aria-label={banco.nome}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.floor(medido.percentual)}
            aria-valuetext={medido.uso}
          >
            <i style={{ width: `${medido.percentual}%` }} />
          </div>
          <p>{medido.uso}</p>
          <p className="medidor__detalhe">{banco.detalhe}</p>
          {medido.nivel !== 'normal' && <p className="medidor__aviso">{avisos[medido.nivel]}</p>}
        </>
      ) : (
        <p role="status">Lendo o espaço...</p>
      )}
    </div>
  );
}

// Links temporários das imagens da página. Sem miniatura, vale a imagem inteira; `null`
// é a imagem que não abriu.
function useUrlsImagens(imagens: readonly ImagemMestre[]): Record<string, string | null> {
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  const chave = imagens.map((imagem) => imagem.id).join();

  useEffect(() => {
    let ativo = true;
    void Promise.all(
      imagens.map(async (imagem) => {
        try {
          return [imagem.id, (await criarUrlMiniatura(imagem)) ?? (await criarUrlImagemCompleta(imagem))] as const;
        } catch {
          return [imagem.id, null] as const;
        }
      }),
    ).then((pares) => {
      if (ativo) setUrls((atuais) => ({ ...atuais, ...Object.fromEntries(pares) }));
    });
    return () => {
      ativo = false;
    };
    // A chave resume a lista, que é nova a cada desenho.
  }, [chave]);

  return urls;
}

function Previa({ imagem, url }: { imagem: ImagemMestre; url: string | null | undefined }) {
  const [quebrada, setQuebrada] = useState<string | null>(null);
  if (url && url !== quebrada) {
    return (
      <img
        className={imagem.tipo === 'pixel_art' ? 'biblioteca__pixel' : undefined}
        src={url}
        alt=""
        loading="lazy"
        onError={() => setQuebrada(url)}
      />
    );
  }
  return <span>{url === undefined ? '' : 'Sem prévia'}</span>;
}

// Aba Biblioteca (F19.1): o espaço livre dos dois bancos e as imagens. O mestre vê todas,
// com onde cada uma é usada, e apaga. O jogador (F19.2) vê as que o banco libera para ele,
// envia, e não apaga nem fica sabendo onde são usadas. Para escolher uma imagem, o caminho
// continua sendo o SeletorImagens.
export function AbaBiblioteca({ papel, email }: { papel: Papel; email: string }) {
  const mestre = papel === 'mestre';
  const [imagens, setImagens] = useState<ImagemMestre[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<FiltroTipoImagem>('todos');
  const [uso, setUso] = useState<FiltroUso>('todas');
  const [ordem, setOrdem] = useState<OrdemMestre>('recentes');
  const [pagina, setPagina] = useState(1);
  const [aberta, setAberta] = useState<ImagemMestre | null>(null);
  const [apagando, setApagando] = useState<ImagemMestre | null>(null);
  const contagemRef = useRef<HTMLParagraphElement>(null);

  const recarregar = useCallback(() => setRecarga((valor) => valor + 1), []);

  useEffect(() => {
    let ativo = true;
    setErro(null);
    buscarImagensDaAba(papel)
      .then((dados) => {
        if (ativo) setImagens(dados);
      })
      .catch((falha: unknown) => {
        if (ativo) setErro(mensagemErro(falha));
      });
    return () => {
      ativo = false;
    };
  }, [papel, recarga]);

  const filtradas = useMemo(
    () => filtrarImagensMestre(imagens ?? [], { busca, tipo, uso, ordem }),
    [imagens, busca, tipo, uso, ordem],
  );
  const resultado = obterPagina(filtradas, pagina);
  const urls = useUrlsImagens(resultado.itens);

  // Mudar um filtro volta à primeira página.
  function aoFiltrar<T extends string>(mudar: (valor: T) => void) {
    return (evento: { target: { value: string } }) => {
      mudar(evento.target.value as T);
      setPagina(1);
    };
  }

  async function apagar(imagem: ImagemMestre) {
    try {
      await apagarImagemBiblioteca({ ...imagem, usos: imagem.usos.length });
      setImagens((atuais) => atuais?.filter(({ id }) => id !== imagem.id) ?? null);
    } catch (falha: unknown) {
      throw new Error(`Não foi possível apagar a imagem: ${mensagemErro(falha)}`);
    } finally {
      recarregar();
    }
    // O cartão que abriu o diálogo sumiu: o foco vai para a contagem, e não para o alto da página.
    requestAnimationFrame(() => contagemRef.current?.focus());
  }

  const total = imagens?.length ?? 0;
  const nomeTotal = `${total} ${total === 1 ? 'imagem' : 'imagens'}`;

  return (
    <section className="biblioteca">
      <h2 className="biblioteca__titulo">
        <IconePixel nome="biblioteca" tamanho={24} />
        Biblioteca
      </h2>

      <Secao titulo="Espaço" nivelTitulo={3} className="moldura-joias">
        <div className="biblioteca__medidores">
          {BANCOS.map((banco) => (
            <Medidor
              key={banco.funcao}
              banco={banco}
              avisos={mestre ? banco.avisos : AVISOS_JOGADOR}
              recarga={recarga}
            />
          ))}
        </div>
      </Secao>

      <Secao
        titulo="Imagens"
        nivelTitulo={3}
        className="moldura-joias"
        acoes={
          <button
            type="button"
            className="botao--primario botao--pequeno"
            aria-expanded={enviando}
            onClick={() => setEnviando((valor) => !valor)}
          >
            {enviando ? 'Fechar envio' : 'Enviar imagem'}
          </button>
        }
      >
        {enviando && (
          <div className="biblioteca__envio">
            <UploadImagem
              ladoMaior={1600}
              onEnviar={async (dados) => {
                await enviarImagemValidada(dados);
                recarregar();
              }}
            />
          </div>
        )}

        {erro && (
          <Estado
            tipo="erro"
            titulo=""
            tamanho="pequeno"
            mensagem={`Não foi possível carregar as imagens: ${erro}`}
            acoes={[{ rotulo: 'Tentar de novo', onClick: recarregar }]}
          />
        )}
        {!imagens && !erro && <EstadoCarregando mensagem="Carregando imagens..." />}
        {imagens && (
          <>
            <div className="biblioteca__filtros">
              <label className="campo">
                <span>Buscar por nome ou etiqueta</span>
                <input type="search" value={busca} onChange={aoFiltrar(setBusca)} />
              </label>
              <label className="campo">
                <span>Tipo</span>
                <select value={tipo} onChange={aoFiltrar<FiltroTipoImagem>(setTipo)}>
                  <option value="todos">Todos</option>
                  <option value="pixel_art">Pixel art</option>
                  <option value="ilustracao">Ilustração</option>
                  <option value="retrato">Retrato</option>
                </select>
              </label>
              {mestre && (
                <label className="campo">
                  <span>Uso</span>
                  <select value={uso} onChange={aoFiltrar<FiltroUso>(setUso)}>
                    <option value="todas">Todas</option>
                    <option value="em_uso">Em uso</option>
                    <option value="sem_uso">Sem uso</option>
                  </select>
                </label>
              )}
              <label className="campo">
                <span>Ordem</span>
                <select value={ordem} onChange={aoFiltrar<OrdemMestre>(setOrdem)}>
                  <option value="recentes">Recentes</option>
                  <option value="maiores">Maiores</option>
                  {mestre && <option value="mais_usadas">Mais usadas</option>}
                </select>
              </label>
            </div>
            <p className="biblioteca__contagem" role="status" tabIndex={-1} ref={contagemRef}>
              {filtradas.length === total ? nomeTotal : `${filtradas.length} de ${nomeTotal}`}
            </p>
            {filtradas.length === 0 ? (
              <Estado
                tipo="vazio"
                titulo=""
                tamanho="pequeno"
                icone={<IconePixel nome="biblioteca" tamanho={48} />}
                mensagem={
                  total > 0
                    ? 'Nenhuma imagem corresponde aos filtros.'
                    : mestre
                      ? 'Nenhuma imagem enviada ainda.'
                      : 'Nenhuma imagem para ver ainda.'
                }
              />
            ) : (
              <ul className="biblioteca__grade" aria-label={mestre ? 'Imagens da campanha' : 'Imagens que você pode ver'}>
                {resultado.itens.map((imagem) => (
                  <li key={imagem.id}>
                    <button type="button" className="biblioteca__imagem" onClick={() => setAberta(imagem)}>
                      <span className="biblioteca__quadro">
                        <Previa imagem={imagem} url={urls[imagem.id]} />
                      </span>
                      <span className="biblioteca__nome">{imagem.nome}</span>
                      <span className="biblioteca__dado">
                        {ROTULO_TIPO[imagem.tipo] ?? imagem.tipo} · {formatarTamanhoImagem(imagem.bytes)}
                      </span>
                      {mestre && (
                        <span className={`biblioteca__dado${imagem.usos.length ? '' : ' biblioteca__dado--livre'}`}>
                          {textoUsos(imagem.usos.length)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {resultado.totalPaginas > 1 && (
              <nav className="biblioteca__paginacao" aria-label="Paginação das imagens">
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  disabled={resultado.pagina === 1}
                  onClick={() => setPagina(resultado.pagina - 1)}
                >
                  Anterior
                </button>
                <span>
                  Página {resultado.pagina} de {resultado.totalPaginas}
                </span>
                <button
                  type="button"
                  className="botao--secundario botao--pequeno"
                  disabled={resultado.pagina === resultado.totalPaginas}
                  onClick={() => setPagina(resultado.pagina + 1)}
                >
                  Próxima
                </button>
              </nav>
            )}
          </>
        )}
      </Secao>

      <DialogoConfirmacao
        aberto={aberta !== null}
        titulo={aberta?.nome}
        rotuloCancelar="Fechar"
        {...(mestre
          ? {
              rotuloConfirmar: 'Apagar',
              // Apagar ainda não apaga: troca este diálogo pelo de confirmação.
              onConfirmar: () => {
                setApagando(aberta);
                setAberta(null);
              },
            }
          : { saidas: [] })}
        onFechar={() => setAberta(null)}
      >
        {aberta && (
          <>
            <div className="biblioteca__quadro biblioteca__quadro--grande">
              <Previa imagem={aberta} url={urls[aberta.id]} />
            </div>
            <dl className="biblioteca__dados">
              <dt>Tipo</dt>
              <dd>{ROTULO_TIPO[aberta.tipo] ?? aberta.tipo}</dd>
              <dt>Tamanho</dt>
              <dd>{formatarTamanhoImagem(aberta.bytes)}</dd>
              <dt>Dimensões</dt>
              <dd>
                {aberta.largura} × {aberta.altura} px
              </dd>
              {/* O jogador não vê o e-mail dos outros, como no Chat. */}
              {aberta.enviado_por && (mestre || aberta.enviado_por === email) && (
                <>
                  <dt>Enviada por</dt>
                  <dd>{mestre ? aberta.enviado_por : 'Você'}</dd>
                </>
              )}
            </dl>
            {!mestre ? null : aberta.usos.length === 0 ? (
              <p>Sem uso. Pode apagar sem afetar nada.</p>
            ) : (
              <>
                <p>{textoUsos(aberta.usos.length)}:</p>
                <ul className="biblioteca__usos">
                  {aberta.usos.map((lugar, indice) => (
                    <li key={indice}>{rotuloUso(lugar)}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </DialogoConfirmacao>

      <DialogoConfirmacao
        aberto={apagando !== null}
        titulo={`Apagar "${apagando?.nome}"?`}
        rotuloConfirmar="Apagar"
        rotuloOcupado="Apagando..."
        onConfirmar={() => (apagando ? apagar(apagando) : undefined)}
        onFechar={() => setApagando(null)}
      >
        <p className="dialogo__aviso">Não tem volta. {avisoApagar(apagando?.usos.length ?? 0)}</p>
      </DialogoConfirmacao>
    </section>
  );
}
